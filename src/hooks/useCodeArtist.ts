// src/hooks/useCodeArtist.ts
import { useCallback } from 'react';
import type { CanvasNode, CanvasEdge } from '../types/canvas';
import {
  applyGraphUpdatesToClientStore,
  applyBackendBatchToClientStore,
} from '../utils/applyGraphUpdates';
import { showNotice } from '../utils/notice';
import {
  runCodeArtistFeature,
  runCodeArtistDisplayFeature,
  fetchCodeArtistTools,
  runCodeArtistExecuteCodeFeature,  // NEW
} from '../features/CodeArtist';
import type { StoredNode, StoredEdge } from '../types/canvas';
import type { BackendUpdateAction } from '../types/backEndUpdates';
import type { EngineTool } from '../types/graph';
// import { API_BASE } from '../features/common';
import { API_BASE } from '../services/canvasApi';

interface UseCodeArtistArgs {
  getGraphId: () => string | null;
  getSelectedNodeIds: () => string[];
  getStoredCanvas?: () => { nodes: StoredNode[]; edges: StoredEdge[] };
  setRfNodes: React.Dispatch<React.SetStateAction<CanvasNode[]>>;
  setRfEdges: React.Dispatch<React.SetStateAction<CanvasEdge[]>>;
  setIsLoading: (loading: boolean) => void;
}

export function useCodeArtist({
  getGraphId,
  getSelectedNodeIds,
  getStoredCanvas,
  setRfNodes,
  setRfEdges,
  setIsLoading,
}: UseCodeArtistArgs) {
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
          console.warn('[CodeArtist display] updates failed:', res.status, res.statusText);
          return;
        }

        const json = (await res.json()) as { batches: BackendUpdateAction[][] };
        const { batches } = json;
        if (Array.isArray(batches) && batches.length > 0) {
          applyBackendBatches(batches);
        }
      } catch (e) {
        console.warn('[CodeArtist display] fetchUpdatesOnce error:', e);
      }
    },
    [applyBackendBatches],
  );

  const runCodeArtist = useCallback(
    async (options?: { extra?: Record<string, any> }) => {
      const graphId = getGraphId();
      if (!graphId) {
        showNotice('No canvas selected');
        return;
      }
      try {
        setIsLoading(true);

        const canvasContent = getStoredCanvas?.();

        const resp = await runCodeArtistFeature({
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
      } catch (e: any) {
        console.error('[CodeArtist] Error:', e);
        showNotice(`CodeArtist failed: ${e?.message ?? String(e)}`);
      } finally {
        setIsLoading(false);
      }
    },
    [getGraphId, getSelectedNodeIds, getStoredCanvas, applyGraphUpdates, setIsLoading],
  );

  const runCodeArtistDisplay = useCallback(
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

        // poll BackendUpdateAction queue while display runs
        const poller = (async () => {
          console.log('[CodeArtist display] Poller started for', graphId);
          while (polling) {
            await fetchUpdatesOnce(graphId);
            await new Promise((r) => setTimeout(r, pollIntervalMs));
          }
        })();

        const resp = await runCodeArtistDisplayFeature({
          graphId,
          selectedNodeIds:
            getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
          extra: options?.extra ?? {},
        });

        if (resp.message) {
          showNotice(resp.message);
        }

        // ensure last updates are applied
        await fetchUpdatesOnce(graphId);

        polling = false;
        await poller;

        // If resp.images is nonempty, you can later surface them in UI.
        // For now, we just ignore or log them.
        if (resp.images?.length) {
          console.log('[CodeArtist display] images:', resp.images);
        }
      } catch (e: any) {
        console.error('[CodeArtist display] Error:', e);
        showNotice(`CodeArtist display failed: ${e?.message ?? String(e)}`);
      } finally {
        setIsLoading(false);
      }
    },
    [getGraphId, getSelectedNodeIds, fetchUpdatesOnce, setIsLoading],
  );

  const openCodeArtistTools = useCallback(async (): Promise<EngineTool[]> => {
    const graphId = getGraphId();
    if (!graphId) {
      showNotice('No canvas selected');
      return [];
    }
    try {
      setIsLoading(true);
      const resp = await fetchCodeArtistTools({
        graphId,
        selectedNodeIds:
          getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
        extra: {},
      });
      return resp.tools ?? [];
    } catch (e: any) {
      console.error('[CodeArtist] Failed to load tools:', e);
      showNotice(`Failed to fetch CodeArtist tools: ${e?.message ?? String(e)}`);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [getGraphId, getSelectedNodeIds, setIsLoading]);

  const runCodeArtistExecuteCode = useCallback(
    async (query: string, options?: { extra?: Record<string, any> }) => {
      const graphId = getGraphId();
      if (!graphId) {
        showNotice('No canvas selected');
        return;
      }

      try {
        setIsLoading(true);

        let polling = true;
        const pollIntervalMs = 800;

        // Start polling backend update queue
        const poller = (async () => {
          console.log('[CodeArtist execute_code] Poller started for', graphId);
          while (polling) {
            await fetchUpdatesOnce(graphId);   // <- calls /LaToile/updates and applyBackendBatches
            await new Promise((r) => setTimeout(r, pollIntervalMs));
          }
        })();

        const resp = await runCodeArtistExecuteCodeFeature({
          graphId,
          selectedNodeIds:
            getSelectedNodeIds().length > 0 ? getSelectedNodeIds() : undefined,
          query,
          extra: options?.extra ?? {},
        });

        if (resp.message) {
          showNotice(resp.message);
        }

        // pick up any last updates
        await fetchUpdatesOnce(graphId);

        polling = false;
        await poller;

        if (resp.images?.length) {
          console.log('[CodeArtist execute_code] images:', resp.images);
        }
      } catch (e: any) {
        console.error('[CodeArtist execute_code] Error:', e);
        showNotice(`CodeArtist code execution failed: ${e?.message ?? String(e)}`);
      } finally {
        setIsLoading(false);
      }
    },
    [getGraphId, getSelectedNodeIds, fetchUpdatesOnce, setIsLoading],
  );

  return {
    runCodeArtist,
    runCodeArtistDisplay,
    openCodeArtistTools,
    runCodeArtistExecuteCode,   // NEW
  };
}
