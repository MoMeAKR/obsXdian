// src/utils/transformStage.ts
import type {
  StoredNode,
  StoredEdge,
  CanvasNode,
  CanvasEdge,
  NodeData,
  EdgeData,
  Side,
  CanvasDocument,
} from '../types/canvas';

function sideToHandleId(side: Side, io: 'source' | 'target'): string {
  return `${side}-${io}`;
}

// Convert Backend JSON -> React Flow Objects
export function storedToReactFlow(doc: CanvasDocument): {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
} {
  const nodes: CanvasNode[] = (doc.nodes || []).map((n): CanvasNode => {
    const x = n.x ?? 0;
    const y = n.y ?? 0;

    // Default values if missing
    const text = n.text ?? '';
    const width = n.width ?? 150;
    const height = n.height ?? 60;
    const color = n.color ?? 0;

    return {
      id: n.id,
      type: 'text',
      position: { x, y },
      style: { width, height }, // Important for React Flow sizing
      data: {
        text,
        width,
        height,
        color,
      } satisfies NodeData,
    };
  });

  const edges: CanvasEdge[] = (doc.edges || []).map((e): CanvasEdge => ({
    id: e.id,
    source: e.fromNode,
    target: e.toNode,
    sourceHandle: sideToHandleId(e.fromSide, 'source'),
    targetHandle: sideToHandleId(e.toSide, 'target'),
    type: 'styled',
    data: {
      fromSide: e.fromSide,
      toSide: e.toSide,
      // NEW: load color from backend if present
      ...(e as any).color ? { color: (e as any).color } : {},
    } satisfies EdgeData,
  }));

  return { nodes, edges };
}

// Convert React Flow Objects -> Backend JSON
export function reactFlowToStored(
  nodes: CanvasNode[],
  edges: CanvasEdge[],
): { nodes: StoredNode[]; edges: StoredEdge[] } {
  const storedNodes: StoredNode[] = nodes.map((rfNode) => {
    const data = rfNode.data;

    // Priority: Style (current dimension from resizing) > Data > Default
    const width = (rfNode.style?.width as number) ?? data.width ?? 150;
    const height = (rfNode.style?.height as number) ?? data.height ?? 60;

    return {
      id: rfNode.id,
      type: 'text',
      text: data.text ?? '',
      x: rfNode.position.x ?? 0,
      y: rfNode.position.y ?? 0,
      width,
      height,
      color: (data.color as string) ?? '0',
    };
  });

  const storedEdges: StoredEdge[] = edges.map((rfEdge) => {
    const data = (rfEdge.data || {}) as EdgeData;

    // NEW: persist edge color if present
    const base: StoredEdge = {
      id: rfEdge.id,
      fromNode: rfEdge.source,
      toNode: rfEdge.target,
      fromSide: data.fromSide ?? 'right',
      toSide: data.toSide ?? 'left',
    };

    // Only attach color if EdgeData has it (keeps backend compat if it ignores it)
    if (data.color) {
      (base as any).color = data.color;
    }

    return base;
  });

  return {
    nodes: storedNodes,
    edges: storedEdges,
  };
}