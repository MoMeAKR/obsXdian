// src/hooks/useStage.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type NodeChange,
  type EdgeChange,
  type Connection,
} from '@xyflow/react';

import type { CanvasNode, CanvasEdge, Side, EdgeData} from '../types/canvas';
import {
  loadVaultList,
  loadCanvas,
  saveCanvasDebounced,
  createCanvas,
} from '../services/canvasApi';
import { storedToReactFlow, reactFlowToStored } from '../utils/transformStage';
import type { EdgeStyleMode } from '../components/canvas/StyledEdge';
import { applyBackendBatchToClientStore } from '../utils/applyGraphUpdates';
import type { BackendUpdateAction } from '../types/backEndUpdates';
// import { API_BASE } from '../features/common';
import { API_BASE } from '../services/canvasApi';
import type { LaToileTool, EngineTool, SurgeonTool, SurgeonInstructionPayload } from '../types/graph';
import { useSurgeon } from './useSurgeon';
import { showNotice } from '../utils/notice';
import { useLaToile } from './useLaToile';
import { useEngine } from './useEngine';
import { useCodeArtist } from './useCodeArtist';

async function fetchUpdatesOnce(
  graphId: string,
  applyBatch: (batches: BackendUpdateAction[][]) => void,
): Promise<void> {
  try {
    const res = await fetch(`${API_BASE}/LaToile/updates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ graph_id: graphId }),
    });

    if (!res.ok) {
      console.warn('fetchUpdatesOnce failed:', res.status, res.statusText);
      return;
    }

    const json = await res.json();
    const { batches } = json as { batches: BackendUpdateAction[][] };
    if (Array.isArray(batches) && batches.length > 0) {
      applyBatch(batches);
    }
  } catch (e) {
    console.warn('fetchUpdatesOnce error:', e);
  }
}

export function useStage() {
  const [vaultList, setVaultList] = useState<string[]>([]);
  const [currentCanvas, setCurrentCanvas] = useState<string>('');

  // Single Source of Truth: React Flow State
  const [rfNodes, setRfNodes] = useState<CanvasNode[]>([]);
  const [rfEdges, setRfEdges] = useState<CanvasEdge[]>([]);
  const [version, setVersion] = useState<number | string | null>(null);

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);


  const [newCanvasName, setNewCanvasName] = useState<string>('');
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [edgeStyleMode, setEdgeStyleMode] = useState<EdgeStyleMode>('orthogonal');
  const [viewportCenter, setViewportCenter] = useState<{ x: number; y: number } | null>(null);

  // Track dirty state to trigger saves
  const [isDirty, setIsDirty] = useState(false);

  // Loading flag to prevent autosave from triggering during initial load
  const isLoadingRef = useRef(false);

  const [isLaToileLoading, setIsLaToileLoading] = useState(false);
  const [isEngineLoading, setIsEngineLoading] = useState(false);
  const [isCodeArtistLoading, setIsCodeArtistLoading] = useState(false);
  const [isSurgeonLoading, setIsSurgeonLoading] = useState(false);

  // UI state for surgeon modal
  const [isSurgeonModalOpen, setIsSurgeonModalOpen] = useState(false);
  const [surgeonTools, setSurgeonTools] = useState<SurgeonTool[]>([]);
  const [surgeonInstruction, setSurgeonInstruction] = useState('');
  const [surgeonSelectedToolId, setSurgeonSelectedToolId] = useState<string | null>(null);

  // Initial Vault Load with auto-selection
  useEffect(() => {
    (async () => {
      const list = await loadVaultList();
      setVaultList(list);

      // Auto-select the first canvas if none is selected yet
      if (!currentCanvas && list.length > 0) {
        setCurrentCanvas(list[0]);
      }
    })();
  }, [currentCanvas]);

  // --- Load Canvas Logic ---
  useEffect(() => {
    if (!currentCanvas) {
      setRfNodes([]);
      setRfEdges([]);
      setVersion(null);
      setSelectedNodeIds([]);
      setIsDirty(false);
      return;
    }

    (async () => {
      isLoadingRef.current = true;
      console.log(`[useStage] Loading canvas: ${currentCanvas}`);

      const doc = await loadCanvas(currentCanvas);
      const { nodes, edges } = storedToReactFlow(doc);

      setRfNodes(nodes);
      setRfEdges(edges);
      setVersion(doc.version);

      setSelectedNodeIds([]);
      setIsDirty(false); // Reset dirty flag after load

      setTimeout(() => {
        isLoadingRef.current = false;
        console.log(`[useStage] Loaded ${nodes.length} nodes`);
      }, 100);
    })();
  }, [currentCanvas]);

  // --- Auto-Save Logic ---
  useEffect(() => {
    if (!currentCanvas) return;
    if (isLoadingRef.current) return;
    if (!isDirty) return;

    const { nodes: storedNodes, edges: storedEdges } = reactFlowToStored(
      rfNodes,
      rfEdges,
    );

    console.log(`[useStage] Auto-saving... Nodes: ${storedNodes.length}`);
    saveCanvasDebounced(currentCanvas, storedNodes, storedEdges, version);

    // prevent repeated triggering
    setIsDirty(false);
  }, [rfNodes, rfEdges, isDirty, currentCanvas, version]);

  // --- React Flow Handlers ---

  const onNodesChange = useCallback(
    (changes: NodeChange<CanvasNode>[]) => {
      if (isLoadingRef.current) return;
      setRfNodes((nds) => {
        const next = applyNodeChanges(changes, nds);
        const selected = next.filter((n) => n.selected).map((n) => n.id);
        if (
          selected.length !== selectedNodeIds.length ||
          !selected.every((id) => selectedNodeIds.includes(id))
        ) {
          setSelectedNodeIds(selected);
        }
        return next;
      });
      setIsDirty(true);
    },
    [selectedNodeIds],
  );

    const onEdgesChange = useCallback((changes: EdgeChange<CanvasEdge>[]) => {
      if (isLoadingRef.current) return;
      setRfEdges((eds) => {
        const next = applyEdgeChanges(changes, eds);

        const selected = next.find((e) => e.selected);
        setSelectedEdgeId(selected ? selected.id : null);

        return next;
      });
      setIsDirty(true);
    }, []);


    const onDeleteSelectedEdge = useCallback(() => {
    if (!selectedEdgeId || isLoadingRef.current) return;

    setRfEdges((edges) => edges.filter((e) => e.id !== selectedEdgeId));
    setSelectedEdgeId(null);
    setIsDirty(true);
  }, [selectedEdgeId]);

  const onSetEdgeColor = useCallback(
  (edgeId: string, color: string) => {
    if (isLoadingRef.current) return;

    setRfEdges((edges) =>
      edges.map((e) =>
        e.id === edgeId
          ? {
              ...e,
              data: {
                ...(e.data ?? {}),
                color, // override color; keep fromSide/toSide and other fields
              } as EdgeData,
            }
          : e,
      ),
    );
    setIsDirty(true);
  },
  [],
);







  const onConnect = useCallback((connection: Connection) => {
    if (isLoadingRef.current) return;

     // Flip nodes (otherwise, for some reason, the directions are flipped)
      let source = connection.target!;
      let target = connection.source!;
      let sourceHandle = connection.targetHandle;
      let targetHandle = connection.sourceHandle;

      // Helper to replace "-target" with "-source" and vice versa
      const toSourceHandle = (h?: string | null) =>
        h ? h.replace(/-target$/, '-source') : h;
      const toTargetHandle = (h?: string | null) =>
        h ? h.replace(/-source$/, '-target') : h;

      // Normalize: sourceHandle must be a "source" handle, targetHandle a "target" handle
      sourceHandle = toSourceHandle(sourceHandle);
      targetHandle = toTargetHandle(targetHandle);

      const flipped: Connection = { source, target, sourceHandle, targetHandle };

    setRfEdges((eds) => {
      const newEdges = addEdge(flipped, eds) as CanvasEdge[];
      return newEdges.map((e) => {
        const parseSide = (h?: string | null): Side => {
          if (!h) return 'right';
          return (h.split('-')[0] as Side) || 'right';
        };
        return {
          ...e,
          data: {
            fromSide: parseSide(e.sourceHandle),
            toSide: parseSide(e.targetHandle),
          },
        };
      });
    });
    setIsDirty(true);
  }, []);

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
    [],
  );

  // Helper to get a node by id
  const getNodeById = useCallback(
    (id: string) => rfNodes.find((n) => n.id === id) ?? null,
    [rfNodes],
  );

  // NEW: capture current text selection and store on selected node(s)
  const syncSelectionFromDom = useCallback(() => {
    // Only handle single selection case (Surgeon uses first selected node)
    if (selectedNodeIds.length === 0) return;

    const nodeId = selectedNodeIds[0];

    // Look for the active textarea inside the React Flow canvas.
    // This assumes only one node is being edited at a time.
    const active = document.activeElement;
    if (!(active instanceof HTMLTextAreaElement)) {
      return;
    }

    const start = active.selectionStart ?? 0;
    const end = active.selectionEnd ?? 0;

    if (start === end) return; // nothing selected

    setRfNodes((nodes) =>
      nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                selectionStart: start,
                selectionEnd: end,
              } as any,
            }
          : n,
      ),
    );
  }, [selectedNodeIds, setRfNodes]);

  const { runLaToile, openLaToileTools } = useLaToile({
    getGraphId: () => currentCanvas || null,
    getSelectedNodeIds: () => selectedNodeIds,
    setRfNodes,
    setRfEdges,
    setIsLoading: (v) => {
      isLoadingRef.current = v;
      setIsLaToileLoading(v);
    },
    fetchUpdatesOnce,
    applyBackendBatches,
    showNotice,
  });

  const { runEngine, runEngineDisplay, openEngineTools } = useEngine({
    getGraphId: () => currentCanvas || null,
    getSelectedNodeIds: () => selectedNodeIds,
    getStoredCanvas: () => reactFlowToStored(rfNodes, rfEdges),
    setRfNodes,
    setRfEdges,
    setIsLoading: (v) => {
      isLoadingRef.current = v;
      setIsEngineLoading(v);
    },
  });

  const {
    runCodeArtist,
    runCodeArtistDisplay,
    openCodeArtistTools,
    runCodeArtistExecuteCode,
  } = useCodeArtist({
    getGraphId: () => currentCanvas || null,
    getSelectedNodeIds: () => selectedNodeIds,
    getStoredCanvas: () => reactFlowToStored(rfNodes, rfEdges),
    setRfNodes,
    setRfEdges,
    setIsLoading: (v) => {
      isLoadingRef.current = v;
      setIsCodeArtistLoading(v);
    },
  });

  const { openSurgeonTools, runSurgeon } = useSurgeon({
    getGraphId: () => currentCanvas || null,
    getSelectedNodeIds: () => selectedNodeIds,
    getNodeById,
    setRfNodes,
    setRfEdges,
    setIsLoading: (v) => {
      isLoadingRef.current = v;
      setIsSurgeonLoading(v);
    },
  });

  // --- Actions ---

  

  const addNode = useCallback(() => {
    if (isLoadingRef.current) return;

    const id = `node-${Date.now()}`;
    const newNode: CanvasNode = {
      id,
      type: 'text',
      position: {
        x: 100 + Math.random() * 50,
        y: 100 + Math.random() * 50,
      },
      style: { width: 150, height: 60 },
      data: {
        text: 'New Node',
        width: 150,
        height: 60,
        color: '0',
      },
    };

    setRfNodes((nodes) => [...nodes, newNode]);
    setIsDirty(true);
  }, []);

  const createNodeAtViewportCenter = useCallback(
    (text: string, color: string = '0') => {
      if (isLoadingRef.current) return;

      const id = `node-${Date.now()}`;
      const position = viewportCenter ?? { x: 200, y: 200 };

      const newNode: CanvasNode = {
        id,
        type: 'text',
        position,
        style: { width: 200, height: 80 },
        data: {
          text,
          width: 200,
          height: 80,
          color,
        },
      };

      setRfNodes((nodes) => [...nodes, newNode]);
      setIsDirty(true);
    },
    [viewportCenter],
  );

  const handleCreateCanvas = useCallback(async () => {
    const trimmed = newCanvasName.trim();
    if (!trimmed) return;
    try {
      const filename = await createCanvas(trimmed);
      const list = await loadVaultList();
      setVaultList(list);
      setCurrentCanvas(filename);
      setNewCanvasName('');
    } catch (e) {
      console.error('Error creating canvas:', e);
    }
  }, [newCanvasName]);

  

  const onSelectColor = useCallback(
    (colorIndex: string) => {
      if (!selectedNodeIds.length || isLoadingRef.current) return;
      setRfNodes((nodes) =>
        nodes.map((n) =>
          selectedNodeIds.includes(n.id)
            ? { ...n, data: { ...n.data, color: colorIndex } }
            : n,
        ),
      );
      setIsDirty(true);
    },
    [selectedNodeIds],
  );

  const onDeleteSelected = useCallback(() => {
    if (!selectedNodeIds.length || isLoadingRef.current) return;

    setRfNodes((nodes) =>
      nodes.filter((n) => !selectedNodeIds.includes(n.id)),
    );
    setRfEdges((edges) =>
      edges.filter(
        (e) =>
          !selectedNodeIds.includes(e.source) &&
          !selectedNodeIds.includes(e.target),
      ),
    );
    setSelectedNodeIds([]);
    setIsDirty(true);
  }, [selectedNodeIds]);

  const handleLaToileToolSelected = useCallback(
    async (tool: LaToileTool) => {
      // For LaToile, node text is just the tool name (activation/prompt)
      // and we mark it with a special color (e.g. violet '6')
      createNodeAtViewportCenter(tool.name, '6');

      await new Promise((r) => setTimeout(r, 2000));
      await runLaToile();
    },
    [createNodeAtViewportCenter, runLaToile],
  );

  const handleEngineToolSelected = useCallback(
    async (tool: EngineTool | LaToileTool) => {
      // For Engine, we now have a dedicated `content` field for the node text.
      // Fall back to desc or name just in case.
      const engineTool = tool as EngineTool;
      const content =
        engineTool.content ??
        engineTool.desc ??
        engineTool.name;

      // Create node at viewport center with the tool content.
      // Color '0' (gray) or any color you prefer for Engine nodes.
      createNodeAtViewportCenter(content, '0');

      // IMPORTANT: no automatic Engine execution after the node is created.
      // User can choose to run Engine manually (sidebar / node toolbar / command palette).
    },
    [createNodeAtViewportCenter],
  );

  const handleCodeArtistToolSelected = useCallback(
    async (tool: EngineTool) => {
      // Same semantics as Engine: content is the node text.
      const content = tool.content ?? tool.desc ?? tool.name;
      // You might choose a different color; here, reuse gray '0'
      createNodeAtViewportCenter(content, '0');
      // No automatic run; user triggers CodeArtist manually.
    },
    [createNodeAtViewportCenter],
  );

  const startSurgeonFlow = useCallback(async () => {
    if (selectedNodeIds.length === 0) {
      showNotice('TheSurgeon: no node selected.');
      return;
    }

    // NEW: ensure selection is synced from any active textarea
    syncSelectionFromDom();

    const nodeId = selectedNodeIds[0];
    const node = getNodeById(nodeId);
    if (!node) {
      showNotice('TheSurgeon: node not found.');
      return;
    }

    const fullText = (node.data as any).text ?? '';
    const selStart = (node.data as any).selectionStart ?? 0;
    const selEnd = (node.data as any).selectionEnd ?? 0;

    console.log('[Surgeon] node data before check (sidebar)', {
      nodeId,
      fullText,
      selStart,
      selEnd,
      selectedText: fullText.slice(selStart, selEnd),
      data: node.data,
    });

    if (!fullText || selStart === selEnd) {
      showNotice('TheSurgeon: no text highlighted in this node.');
      return;
    }

    const tools = await openSurgeonTools();
    console.log('[Surgeon] tools from backend:', tools);
    setSurgeonTools(tools);
    setSurgeonSelectedToolId(tools[0]?.id ?? null);
    setSurgeonInstruction('');
    setIsSurgeonModalOpen(true);
  }, [selectedNodeIds, getNodeById, openSurgeonTools, syncSelectionFromDom]);

  const handleSurgeonConfirm = useCallback(async () => {
    if (selectedNodeIds.length === 0) {
      setIsSurgeonModalOpen(false);
      return;
    }
    const nodeId = selectedNodeIds[0];
    const node = getNodeById(nodeId);
    if (!node) {
      setIsSurgeonModalOpen(false);
      return;
    }

    const fullText = (node.data as any).text ?? '';
    const selStart = (node.data as any).selectionStart ?? 0;
    const selEnd = (node.data as any).selectionEnd ?? 0;
    const selectedText = fullText.slice(selStart, selEnd);

    const instruction = surgeonInstruction.trim();
    if (!instruction) {
      showNotice('TheSurgeon: instruction is empty, cancelled.');
      setIsSurgeonModalOpen(false);
      return;
    }

    console.log('[Surgeon] confirm payload', {
      fullText,
      selStart,
      selEnd,
      selectedText,
    });

    const payload: SurgeonInstructionPayload = {
      instruction,
      node_id: nodeId,
      full_text: fullText,
      selected_text: selectedText,
      selection_from: selStart,
      selection_to: selEnd,
      tool_id: surgeonSelectedToolId ?? undefined,
    };

    setIsSurgeonModalOpen(false);
    await runSurgeon(payload);
  }, [
    selectedNodeIds,
    getNodeById,
    surgeonInstruction,
    surgeonSelectedToolId,
    runSurgeon,
  ]);
return {
    vaultList,
    currentCanvas,
    setCurrentCanvas,
    rfNodes,
    rfEdges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    newCanvasName,
    setNewCanvasName,
    handleCreateCanvas,
    selectedNodeIds,
    onSelectColor,
    onDeleteSelected,
    edgeStyleMode,
    setEdgeStyleMode,
    runLaToile,
    viewportCenter,
    setViewportCenter,
    openLaToileTools,
    handleLaToileToolSelected,
    isLaToileLoading,

    // new for Engine
    runEngine,
    runEngineDisplay,
    openEngineTools,
    handleEngineToolSelected,
    isEngineLoading,

    // CodeArtist
    runCodeArtist,
    runCodeArtistDisplay,
    openCodeArtistTools,
    handleCodeArtistToolSelected,
    runCodeArtistExecuteCode,
    isCodeArtistLoading,

    // Surgeon
    startSurgeonFlow,
    handleSurgeonConfirm,
    isSurgeonModalOpen,
    setIsSurgeonModalOpen,
    surgeonTools,
    surgeonInstruction,
    setSurgeonInstruction,
    surgeonSelectedToolId,
    setSurgeonSelectedToolId,

    // Edge selection / delete
    selectedEdgeId,
    onDeleteSelectedEdge,
    onSetEdgeColor
  };
}
