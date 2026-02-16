// src/hooks/useEngine.ts
import { useCallback } from 'react';
import type { CanvasNode, CanvasEdge } from '../types/canvas';
import { applyGraphUpdatesToClientStore, applyBackendBatchToClientStore } from '../utils/applyGraphUpdates';
import { showNotice } from '../utils/notice';
import {
  runEngineFeature,
  runEngineDisplayFeature,
  fetchEngineTools,
} from '../features/Engine';
import type { EngineTool } from '../types/graph';
import type { BackendUpdateAction } from '../types/backEndUpdates';
// import { API_BASE } from '../features/common';
import { API_BASE } from '../services/canvasApi';

import type { StoredNode, StoredEdge } from '../types/canvas';

interface UseEngineArgs {
  getGraphId: () => string | null;
  getSelectedNodeIds: () => string[];
  getStoredCanvas?: () => { nodes: StoredNode[]; edges: StoredEdge[] };
  setRfNodes: React.Dispatch<React.SetStateAction<CanvasNode[]>>;
  setRfEdges: React.Dispatch<React.SetStateAction<CanvasEdge[]>>;
  setIsLoading: (loading: boolean) => void;
}

export function useEngine({
  getGraphId,
  getSelectedNodeIds,
  getStoredCanvas,
  setRfNodes,
  setRfEdges,
  setIsLoading,
}: UseEngineArgs) {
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
          console.warn('[Engine display] updates failed:', res.status, res.statusText);
          return;
        }

        const json = (await res.json()) as { batches: BackendUpdateAction[][] };
        const { batches } = json;
        if (Array.isArray(batches) && batches.length > 0) {
          applyBackendBatches(batches);
        }
      } catch (e) {
        console.warn('[Engine display] fetchUpdatesOnce error:', e);
      }
    },
    [applyBackendBatches],
  );

  const runEngine = useCallback(
    async (options?: { extra?: Record<string, any> }) => {
      const graphId = getGraphId();
      if (!graphId) {
        showNotice('No canvas selected');
        return;
      }
      try {
        setIsLoading(true);

        const canvasContent = getStoredCanvas?.();

        const resp = await runEngineFeature({
          graphId,
          selectedNodeIds:
            getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
          extra: options?.extra ?? {},
          canvasContent,
        });

        if (resp.updates?.length) {
          applyGraphUpdates(resp.updates);
        }
        if (resp.message) {
          showNotice(resp.message);
        }

        // If Engine returns images, you can handle them here later.

      } catch (e: any) {
        console.error('[Engine] Error:', e);
        showNotice(`Engine failed: ${e?.message ?? String(e)}`);
      } finally {
        setIsLoading(false);
      }
    },
    [getGraphId, getSelectedNodeIds, getStoredCanvas, applyGraphUpdates, setIsLoading],
  );

  const runEngineDisplay = useCallback(
    async (options?: { extra?: Record<string, any> }) => {
      const graphId = getGraphId();
      if (!graphId) {
        showNotice('No canvas selected');
        return;
      }

      try {
        setIsLoading(true);

        let polling = true;
        const pollIntervalMs = 800;

        // Start a poller in parallel, like LaToile
        const poller = (async () => {
          console.log('[Engine display] Poller started for', graphId);
          while (polling) {
            await fetchUpdatesOnce(graphId);
            await new Promise((r) => setTimeout(r, pollIntervalMs));
          }
        })();

        const resp = await runEngineDisplayFeature({
          graphId,
          selectedNodeIds:
            getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
          extra: options?.extra ?? {},
        });

        if (resp.message) {
          showNotice(resp.message);
        }

        // Ensure we pick up any last updates
        await fetchUpdatesOnce(graphId);

        // Stop the poller
        polling = false;
        await poller;
      } catch (e: any) {
        console.error('[Engine display] Error:', e);
        showNotice(`Engine display failed: ${e?.message ?? String(e)}`);
      } finally {
        setIsLoading(false);
      }
    },
    [getGraphId, getSelectedNodeIds, fetchUpdatesOnce, setIsLoading],
  );

  const openEngineTools = useCallback(async (): Promise<EngineTool[]> => {
    const graphId = getGraphId();
    if (!graphId) {
      showNotice('No canvas selected');
      return [];
    }
    try {
      setIsLoading(true);
      const resp = await fetchEngineTools({
        graphId,
        selectedNodeIds:
          getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
        extra: {},
      });
      return resp.tools ?? [];
    } catch (e: any) {
      console.error('[Engine] Failed to load tools:', e);
      showNotice(`Failed to fetch Engine tools: ${e?.message ?? String(e)}`);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [getGraphId, getSelectedNodeIds, setIsLoading]);

  return { runEngine, runEngineDisplay, openEngineTools };
}
