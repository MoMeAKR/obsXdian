// src/hooks/useLaToile.ts
import { useCallback } from 'react';
// import { API_BASE } from '../features/common';
import { API_BASE } from '../services/canvasApi';
import { runLaToileFeature, fetchLaToileTools } from '../features/LaToile';
import type { CanvasNode, CanvasEdge } from '../types/canvas';
import type { BackendUpdateAction, UpdatesResponse } from '../types/backEndUpdates';
import { applyBackendBatchToClientStore } from '../utils/applyGraphUpdates';
import { showNotice } from '../utils/notice';
import type { LaToileTool } from '../types/graph';

interface UseLaToileArgs {
  getGraphId: () => string | null;
  getSelectedNodeIds: () => string[];
  setRfNodes: React.Dispatch<React.SetStateAction<CanvasNode[]>>;
  setRfEdges: React.Dispatch<React.SetStateAction<CanvasEdge[]>>;
  setIsLoading: (loading: boolean) => void;
}

export function useLaToile({
  getGraphId,
  getSelectedNodeIds,
  setRfNodes,
  setRfEdges,
  setIsLoading,
}: UseLaToileArgs) {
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

        if (!res.ok) return;

        const json = (await res.json()) as UpdatesResponse;
        const { batches } = json;
        if (Array.isArray(batches) && batches.length > 0) {
          applyBackendBatches(batches);
        }
      } catch (e) {
        console.warn('fetchUpdatesOnce error:', e);
      }
    },
    [applyBackendBatches],
  );

  const runLaToile = useCallback(
    async (options?: { query?: string; extra?: Record<string, any> }) => {
      const graphId = getGraphId();
      if (!graphId) return;

      console.log('[LaToile] Executing...', graphId);

      let polling = true;
      const pollIntervalMs = 800;

      const poller = (async () => {
        console.log('[LaToile] Poller started for', graphId);
        while (polling) {
          await fetchUpdatesOnce(graphId);
          await new Promise((r) => setTimeout(r, pollIntervalMs));
        }
      })();

      try {
        setIsLoading(true);

        const resp = await runLaToileFeature({
          graphId,
          selectedNodeIds:
            getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
          extra: { query: options?.query, ...(options?.extra ?? {}) },
        });

        if (resp.message) {
          showNotice(resp.message);
        }

        // grab any last updates
        await fetchUpdatesOnce(graphId);
      } catch (e: any) {
        console.error('[LaToile] Error:', e);
        showNotice(`LaToile failed: ${e?.message ?? String(e)}`);
      } finally {
        polling = false;
        await poller;
        setIsLoading(false);
      }
    },
    [getGraphId, getSelectedNodeIds, fetchUpdatesOnce, setIsLoading],
  );

  const openLaToileTools = useCallback(async (): Promise<LaToileTool[]> => {
    const graphId = getGraphId();
    if (!graphId) {
      showNotice('No canvas selected');
      return [];
    }

    try {
      setIsLoading(true);
      console.log('[LaToile] Fetching tools...');

      const resp = await fetchLaToileTools({
        graphId,
        selectedNodeIds:
          getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
        extra: {},
      });

      return resp.tools ?? [];
    } catch (e: any) {
      console.error('[LaToile] Failed to load tools:', e);
      showNotice(`Failed to fetch tools: ${e?.message ?? String(e)}`);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [getGraphId, getSelectedNodeIds, setIsLoading]);

  return { runLaToile, openLaToileTools };
}
