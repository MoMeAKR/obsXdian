// src/components/canvas/CanvasView.tsx
import type { FC } from 'react';
import {
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useState,
} from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  type NodeChange,
  type EdgeChange,
  type Connection,
  Background,
  useOnViewportChange,
  useReactFlow,
  useStoreApi,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import {
  Wand2,
  Zap,
  Wrench,
  Palette as PaletteIcon,
  Trash2,
  Cpu,
  Eye,
  FlaskConical,
  Stethoscope,
} from 'lucide-react';

import type { CanvasNode, CanvasEdge } from '../../types/canvas';
import TextNode from './TextNode';
import NodeToolbar, { ToolbarButton } from './NodeToolbar';
import StyledEdge, { type EdgeStyleMode } from './StyledEdge';
import EdgeDeleteBubble from './EdgeDeleteBubble';

interface CanvasViewProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  onNodesChange: (changes: NodeChange<CanvasNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<CanvasEdge>[]) => void;
  onConnect: (connection: Connection) => void;
  selectedNodeIds: string[];
  onSelectColor: (colorIndex: string) => void;
  onDeleteSelected: () => void;
  edgeStyleMode: EdgeStyleMode;
  onViewportCenterChange?: (pos: { x: number; y: number }) => void;

  onRunLaToile?: () => void;
  onOpenLaToileTools?: () => void;

  onRunEngine?: () => void;
  onRunEngineDisplay?: () => void;
  onOpenEngineTools?: () => void;

  onRunCodeArtist?: () => void;
  onRunCodeArtistDisplay?: () => void;
  onOpenCodeArtistTools?: () => void;
  onOpenCodeArtistExecuteCode?: () => void;

  onRunSurgeon?: () => void;

  // Edge delete bubble
  selectedEdgeId?: string | null;
  onDeleteSelectedEdge?: () => void;
}

const nodeTypes = {
  text: TextNode,
};

// wrap StyledEdge to inject edgeStyleMode from ReactFlow's edge `data` or global
const edgeTypes = {
  styled: (props: any) => <StyledEdge {...props} styleMode={props.data?.styleMode} />,
};

const CanvasViewInner: FC<CanvasViewProps> = ({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  selectedNodeIds,
  onSelectColor,
  onDeleteSelected,
  edgeStyleMode,
  onViewportCenterChange,

  onRunLaToile,
  onOpenLaToileTools,

  onRunEngine,
  onRunEngineDisplay,
  onOpenEngineTools,

  onRunCodeArtist,
  onRunCodeArtistDisplay,
  onOpenCodeArtistTools,
  onOpenCodeArtistExecuteCode,

  onRunSurgeon,
  selectedEdgeId,
  onDeleteSelectedEdge,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerRect, setContainerRect] = useState<DOMRect | null>(null);
  const lastCenterRef = useRef<{ x: number; y: number } | null>(null);

  // Local viewport state updated only from useOnViewportChange
  const [viewportState, setViewportState] = useState<{ x: number; y: number; zoom: number }>({ x: 0, y: 0, zoom: 1 });

  const reactFlowInstance = useReactFlow();
  const store = useStoreApi();

  // Smoothed scroll → pan
  const wheelVelocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const animFrameRef = useRef<number | null>(null);

  const animatePan = useCallback(() => {
    const { vx, vy } = wheelVelocityRef.current;

    // If almost no velocity, stop animating
    if (Math.abs(vx) < 0.1 && Math.abs(vy) < 0.1) {
      wheelVelocityRef.current = { vx: 0, vy: 0 };
      animFrameRef.current = null;
      return;
    }

    const { transform } = store.getState();
    const [x, y, zoom] = transform;

    // Apply a fraction of the velocity each frame
    const nextX = x - vx;
    const nextY = y - vy;

    reactFlowInstance.setViewport({ x: nextX, y: nextY, zoom }, { duration: 0 });

    // Friction: tweak for “glide” feel (0.85–0.95 typically)
    const friction = 0.90;
    wheelVelocityRef.current = { vx: vx * friction, vy: vy * friction };

    animFrameRef.current = requestAnimationFrame(animatePan);
  }, [reactFlowInstance, store]);

  const handleWheel = useCallback(
    (event: WheelEvent) => {
      // Let ctrl/cmd + scroll pass through (if you later want zoom shortcuts)
      if (event.ctrlKey || event.metaKey) return;

      event.preventDefault();

      // Speed: tweak to reduce / increase jumpiness.
      const speedX = 0.45;
      const speedY = 0.22; // smaller to tame vertical movement

      const vx = wheelVelocityRef.current.vx + event.deltaX * speedX;
      const vy = wheelVelocityRef.current.vy + event.deltaY * speedY;

      wheelVelocityRef.current = { vx, vy };

      // Start animation loop if not already running
      if (animFrameRef.current === null) {
        animFrameRef.current = requestAnimationFrame(animatePan);
      }
    },
    [animatePan],
  );

  useLayoutEffect(() => {
    const updateRect = () => {
      if (containerRef.current) {
        setContainerRect(containerRef.current.getBoundingClientRect());
      }
    };
    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, []);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handler = (e: WheelEvent) => handleWheel(e);

    // passive: false so preventDefault works
    el.addEventListener('wheel', handler, { passive: false });

    return () => {
      el.removeEventListener('wheel', handler as any);
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [handleWheel]);

  useOnViewportChange({
    onChange: useCallback((vp) => {
      setViewportState({ x: vp.x, y: vp.y, zoom: vp.zoom });
    }, []),
    onEnd: useCallback(
      (viewport) => {
        if (!onViewportCenterChange || !containerRect) return;

        const centerScreenX = containerRect.left + containerRect.width / 2;
        const centerScreenY = containerRect.top + containerRect.height / 2;

        const graphX = (centerScreenX - viewport.x) / viewport.zoom;
        const graphY = (centerScreenY - viewport.y) / viewport.zoom;

        const next = { x: graphX, y: graphY };
        const prev = lastCenterRef.current;

        if (!prev || Math.abs(prev.x - next.x) > 0.5 || Math.abs(prev.y - next.y) > 0.5) {
          lastCenterRef.current = next;
          onViewportCenterChange(next);
        }
      },
      [onViewportCenterChange, containerRect],
    ),
  });

  const selectedNodes = useMemo(
    () => nodes.filter((n) => selectedNodeIds.includes(n.id)),
    [nodes, selectedNodeIds],
  );

  // Preserve edge.selected while injecting styleMode
  const edgesWithStyle = useMemo(
    () =>
      edges.map((e) => ({
        ...e,
        data: {
          ...(e.data ?? {}),
          styleMode: edgeStyleMode,
        },
        selected: e.selected,
      })),
    [edges, edgeStyleMode],
  );

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId),
    [edges, selectedEdgeId],
  );

  // Simple midpoint between node centers, converted from graph -> screen
  // const edgeBubblePos = useMemo(() => {
  //   if (!selectedEdge || !containerRect) return null;

  //   const sourceNode = nodes.find((n) => n.id === selectedEdge.source);
  //   const targetNode = nodes.find((n) => n.id === selectedEdge.target);
  //   if (!sourceNode || !targetNode) return null;

  //   const sWidth = (sourceNode.style?.width as number) ?? sourceNode.data.width ?? 150;
  //   const sHeight = (sourceNode.style?.height as number) ?? sourceNode.data.height ?? 60;
  //   const tWidth = (targetNode.style?.width as number) ?? targetNode.data.width ?? 150;
  //   const tHeight = (targetNode.style?.height as number) ?? targetNode.data.height ?? 60;

  //   // Graph coords: centers of source/target nodes
  //   const sx = sourceNode.position.x + sWidth / 2;
  //   const sy = sourceNode.position.y + sHeight / 2;
  //   const tx = targetNode.position.x + tWidth / 2;
  //   const ty = targetNode.position.y + tHeight / 2;

  //   const mx = (sx + tx) / 2;
  //   const my = (sy + ty) / 2;

  //   const { x: vx, y: vy, zoom } = viewportState;

  //   // Graph -> screen -> container local
  //   const screenX = mx * zoom + vx - containerRect.left;
  //   const screenY = my * zoom + vy - containerRect.top;

  //   return { x: screenX, y: screenY };
  // }, [selectedEdge, nodes, containerRect, viewportState]);
  const edgeBubblePos = useMemo(() => {
  if (!selectedEdge || !containerRect) return null;

  const sourceNode = reactFlowInstance.getNode(selectedEdge.source);
  const targetNode = reactFlowInstance.getNode(selectedEdge.target);
  if (!sourceNode || !targetNode) return null;

  const sWidth =
    (sourceNode.width as number | undefined) ??
    (sourceNode.style?.width as number | undefined) ??
    (sourceNode.data as any)?.width ??
    150;
  const sHeight =
    (sourceNode.height as number | undefined) ??
    (sourceNode.style?.height as number | undefined) ??
    (sourceNode.data as any)?.height ??
    60;

  const tWidth =
    (targetNode.width as number | undefined) ??
    (targetNode.style?.width as number | undefined) ??
    (targetNode.data as any)?.width ??
    150;
  const tHeight =
    (targetNode.height as number | undefined) ??
    (targetNode.style?.height as number | undefined) ??
    (targetNode.data as any)?.height ??
    60;

  const sPos = (sourceNode as any).positionAbsolute ?? sourceNode.position;
  const tPos = (targetNode as any).positionAbsolute ?? targetNode.position;

  const sx = sPos.x + sWidth / 2;
  const sy = sPos.y + sHeight / 2;
  const tx = tPos.x + tWidth / 2;
  const ty = tPos.y + tHeight / 2;

  const mx = (sx + tx) / 2;
  const my = (sy + ty) / 2;

  const { x: vx, y: vy, zoom } = viewportState;

  const screenX = mx * zoom + vx - containerRect.left;
  const screenY = my * zoom + vy - containerRect.top;

  return { x: screenX, y: screenY };
}, [selectedEdge, containerRect, viewportState, reactFlowInstance]);



  const colorOptions: {
    index: string;
    label: string;
    className: string;
  }[] = [
    { index: '0', label: 'Default', className: 'node-color-swatch node-color-swatch--0' },
    { index: '1', label: 'Red',     className: 'node-color-swatch node-color-swatch--1' },
    { index: '2', label: 'Orange',  className: 'node-color-swatch node-color-swatch--2' },
    { index: '3', label: 'Yellow',  className: 'node-color-swatch node-color-swatch--3' },
    { index: '4', label: 'Green',   className: 'node-color-swatch node-color-swatch--4' },
    { index: '5', label: 'Blue',    className: 'node-color-swatch node-color-swatch--5' },
    { index: '6', label: 'Violet',  className: 'node-color-swatch node-color-swatch--6' },
  ];

  const topButtons: ToolbarButton[] = useMemo(
    () => [
      // Heuristics category
      {
        icon: <Wand2 size={10} />,
        tooltip: 'Heuristics',
        mode: 'group',
        submenuDirection: 'vertical',
        submenu: [
          {
            icon: <Wrench size={10} />,
            tooltip: 'Open heuristics',
            callback: () => {
              console.info('[Heuristics] Open heuristics (TODO: hook to backend)');
            },
          },
          {
            icon: <FlaskConical size={10} />,
            tooltip: 'Edit JSON',
            callback: () => {
              console.info('[Heuristics] Edit JSON (TODO: open JSON editor modal)');
            },
          },
          {
            icon: <Eye size={10} />,
            tooltip: 'Fullscreen node',
            callback: () => {
              console.info('[Heuristics] Fullscreen node (TODO: implement fullscreen view)');
            },
          },
          {
            icon: <Stethoscope size={10} />,
            tooltip: 'TheSurgeon (node selection)',
            callback: () => onRunSurgeon?.(),
          },
        ],
      },

      // LaToile
      {
        icon: <Zap size={10} />,
        tooltip: 'LaToile',
        mode: 'group',
        submenuDirection: 'vertical',
        submenu: [
          {
            icon: <Zap size={10} />,
            tooltip: 'Execute LaToile',
            callback: () => onRunLaToile?.(),
          },
          {
            icon: <Wrench size={10} />,
            tooltip: 'LaToile Tools',
            callback: () => onOpenLaToileTools?.(),
          },
        ],
      },

      // CodeArtist
      {
        icon: <PaletteIcon size={10} />,
        tooltip: 'CodeArtist',
        mode: 'group',
        submenuDirection: 'vertical',
        submenu: [
          {
            icon: <PaletteIcon size={10} />,
            tooltip: 'Execute CodeArtist',
            callback: () => onRunCodeArtist?.(),
          },
          {
            icon: <Eye size={10} />,
            tooltip: 'Display results',
            callback: () => onRunCodeArtistDisplay?.(),
          },
          {
            icon: <FlaskConical size={10} />,
            tooltip: 'Test code',
            callback: () => onOpenCodeArtistExecuteCode?.(),
          },
          {
            icon: <Wrench size={10} />,
            tooltip: 'CodeArtist tools',
            callback: () => onOpenCodeArtistTools?.(),
          },
          {
            icon: <Trash2 size={10} />,
            tooltip: 'Clean node descendents',
            callback: () => {
              console.info('[CodeArtist] Clean node descendents (TODO: wire execute_clean)');
            },
          },
          {
            icon: <Wand2 size={10} />,
            tooltip: 'Transform node',
            callback: () => {
              console.info('[CodeArtist] Transform node (TODO: wire transformNode)');
            },
          },
        ],
      },

      // Engine
      {
        icon: <Cpu size={10} />,
        tooltip: 'Engine',
        mode: 'group',
        submenuDirection: 'vertical',
        submenu: [
          {
            icon: <Cpu size={10} />,
            tooltip: 'Execute Engine',
            callback: () => onRunEngine?.(),
          },
          {
            icon: <Eye size={10} />,
            tooltip: 'Display results',
            callback: () => onRunEngineDisplay?.(),
          },
          {
            icon: <Wrench size={10} />,
            tooltip: 'Engine tools',
            callback: () => onOpenEngineTools?.(),
          },
        ],
      },

      // Color picker: actual swatches
      {
        icon: <PaletteIcon size={10} />,
        tooltip: 'Node color',
        mode: 'group',
        submenuDirection: 'horizontal',
        submenu: colorOptions.map((c) => ({
          icon: <span className={c.className} />,
          tooltip: c.label,
          callback: () => onSelectColor(c.index),
        })),
      },

      // Delete
      {
        icon: <Trash2 size={10} />,
        tooltip: 'Delete selected node(s)',
        mode: 'single',
        callback: () => onDeleteSelected(),
      },
    ],
    [
      onRunLaToile,
      onOpenLaToileTools,
      onRunEngine,
      onRunEngineDisplay,
      onOpenEngineTools,
      onRunCodeArtist,
      onRunCodeArtistDisplay,
      onOpenCodeArtistExecuteCode,
      onOpenCodeArtistTools,
      onRunSurgeon,
      onSelectColor,
      onDeleteSelected,
    ],
  );

  const bottomButtons: ToolbarButton[] = useMemo(
    () => [
      {
        icon: <Trash2 size={10} />,
        label: 'Delete',
        callback: () => onDeleteSelected(),
      },
    ],
    [onDeleteSelected],
  );

  return (
    <div className="canvas-root">
      <div
        ref={containerRef}
        className="canvas-container"
      >
        <ReactFlow<CanvasNode, CanvasEdge>
          nodes={nodes}
          edges={edgesWithStyle}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          colorMode="dark"
          defaultEdgeOptions={{ type: 'styled' }}
          snapToGrid
          snapGrid={[16, 16]}
          selectionOnDrag
          selectionMode="partial"
          panOnDrag={[1]}          // middle mouse drag pans (kept)
          panOnScroll={false}      // we override wheel handling ourselves
          zoomOnScroll={false}     // so wheel doesn’t zoom
          zoomOnPinch
          zoomOnDoubleClick={false}
        >
          <Background id="dots" variant="dots" gap={16} size={1} color="#4b5563" />
        </ReactFlow>

        {edgeBubblePos && onDeleteSelectedEdge && (
          <EdgeDeleteBubble
            x={edgeBubblePos.x}
            y={edgeBubblePos.y}
            onDelete={onDeleteSelectedEdge}
          />
        )}

        {containerRect && selectedNodes.length > 0 && (
          <NodeToolbar
            key={`toolbar-${selectedNodes[0].id}`}
            node={selectedNodes[0]}
            buttonsTop={topButtons}
            buttonsBottom={bottomButtons}
            containerRect={containerRect}
            viewport={viewportState}
          />
        )}
      </div>
    </div>
  );
};

const CanvasView: FC<CanvasViewProps> = (props) => (
  <ReactFlowProvider>
    <CanvasViewInner {...props} />
  </ReactFlowProvider>
);

export default CanvasView;
