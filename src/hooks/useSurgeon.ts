// src/hooks/useSurgeon.ts
import { useCallback } from 'react';
import type { CanvasNode, CanvasEdge } from '../types/canvas';
import type { BackendUpdateAction } from '../types/backEndUpdates';
// import { API_BASE } from '../features/common';
import { API_BASE } from '../services/canvasApi';
import {
  applyGraphUpdatesToClientStore,
  applyBackendBatchToClientStore,
} from '../utils/applyGraphUpdates';
import { showNotice } from '../utils/notice';
import {
  fetchSurgeonTools,
  runSurgeonFeature,
} from '../features/Surgeon';
import type { SurgeonTool, SurgeonInstructionPayload } from '../types/graph';

interface UseSurgeonArgs {
  getGraphId: () => string | null;
  getSelectedNodeIds: () => string[];
  getNodeById: (id: string) => CanvasNode | undefined;
  setRfNodes: React.Dispatch<React.SetStateAction<CanvasNode[]>>;
  setRfEdges: React.Dispatch<React.SetStateAction<CanvasEdge[]>>;
  setIsLoading: (loading: boolean) => void;
}

export function useSurgeon({
  getGraphId,
  getSelectedNodeIds,
  getNodeById,
  setRfNodes,
  setRfEdges,
  setIsLoading,
}: UseSurgeonArgs) {
  const applyGraphUpdates = useCallback(
    (updates: any[] | undefined) => {
      if (!updates || updates.length === 0) return;
      setRfNodes((prevNodes) => {
        let nodes = prevNodes;
        setRfEdges((prevEdges) => {
          const { nodes: updatedNodes, edges: updatedEdges } =
            applyGraphUpdatesToClientStore(nodes, prevEdges, updates);
          nodes = updatedNodes;
          return updatedEdges;
        });
        return nodes;
      });
    },
    [setRfNodes, setRfEdges],
  );

  const openSurgeonTools = useCallback(async (): Promise<SurgeonTool[]> => {
    const graphId = getGraphId();
    if (!graphId) {
      showNotice('No canvas selected');
      return [];
    }
    try {
      setIsLoading(true);
      const resp = await fetchSurgeonTools({
        graphId,
        selectedNodeIds:
          getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
        extra: {},
      });
      return resp.tools ?? [];
    } catch (e: any) {
      console.error('[Surgeon] Failed to load tools:', e);
      showNotice(`Failed to fetch Surgeon tools: ${e?.message ?? String(e)}`);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [getGraphId, getSelectedNodeIds, setIsLoading]);

  const applyBackendBatches = useCallback(
    (batches: BackendUpdateAction[][]) => {
      setRfNodes((prevNodes) => {
        let nodes = prevNodes;
        setRfEdges((prevEdges) => {
          let edges = prevEdges;
          for (const batch of batches) {
            const result = applyBackendBatchToClientStore(nodes, edges, batch);
            nodes = result.nodes;
            edges = result.edges;
          }
          return edges;
        });
        return nodes;
      });
    },
    [setRfNodes, setRfEdges],
  );

  const fetchUpdatesOnce = useCallback(
    async (graphId: string) => {
      try {
        const res = await fetch(`${API_BASE}/LaToile/updates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ graph_id: graphId }),
        });

        if (!res.ok) {
          console.warn('[Surgeon] updates failed:', res.status, res.statusText);
          return;
        }

        const json = (await res.json()) as { batches: BackendUpdateAction[][] };
        const { batches } = json;
        if (Array.isArray(batches) && batches.length > 0) {
          applyBackendBatches(batches);
        }
      } catch (e) {
        console.warn('[Surgeon] fetchUpdatesOnce error:', e);
      }
    },
    [applyBackendBatches],
  );

  const runSurgeon = useCallback(
    async (payload: SurgeonInstructionPayload) => {
      const graphId = getGraphId();
      if (!graphId) {
        showNotice('No canvas selected');
        return;
      }
      const nodeId = payload.node_id;
      if (!nodeId) {
        showNotice('Surgeon: missing node id');
        return;
      }

      try {
        setIsLoading(true);

        let polling = true;
        const pollIntervalMs = 800;

        // poll the BackendUpdateAction queue while Surgeon runs
        const poller = (async () => {
          console.log('[Surgeon] Poller started for', graphId);
          while (polling) {
            await fetchUpdatesOnce(graphId);
            await new Promise((r) => setTimeout(r, pollIntervalMs));
          }
        })();

        const resp = await runSurgeonFeature({
          graphId,
          selectedNodeId: nodeId,
          payload,
          extra: {},
        });

        if (resp.message) {
          showNotice(resp.message);
        }

        // pick up any last updates
        await fetchUpdatesOnce(graphId);

        polling = false;
        await poller;
      } catch (e: any) {
        console.error('[Surgeon] Error:', e);
        showNotice(`Surgeon failed: ${e?.message ?? String(e)}`);
      } finally {
        setIsLoading(false);
      }
    },
    [getGraphId, fetchUpdatesOnce, setIsLoading],
  );

  return { openSurgeonTools, runSurgeon };
}
