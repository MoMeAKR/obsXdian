// src/utils/applyGraphUpdates.ts
import type { GraphUpdate } from '../types/graph';
import type { CanvasNode, CanvasEdge } from '../types/canvas';
import type { BackendUpdateAction } from '../types/backEndUpdates';

export function applyGraphUpdatesToClientStore(
  nodes: CanvasNode[],
  edges: CanvasEdge[],
  updates: GraphUpdate[],
): { nodes: CanvasNode[]; edges: CanvasEdge[] } {
  let newNodes = [...nodes];
  let newEdges = [...edges];

  for (const u of updates) {
    switch (u.op) {
      case 'add':
        if (u.node) {
          const n = u.node;
          const newNode: CanvasNode = {
            id: n.id,
            type: 'text', // currently you only have 'text' nodes
            position: { x: n.x, y: n.y },
            style: { width: n.width, height: n.height },
            data: {
              text: n.text,
              width: n.width,
              height: n.height,
              color: n.color,
            },
          };
          newNodes.push(newNode);
        }
        break;

      case 'update':
        if (u.node) {
          const n = u.node;
          newNodes = newNodes.map((node) =>
            node.id === n.id
              ? {
                  id: n.id,
                  type: 'text',
                  position: { x: n.x, y: n.y },
                  style: { width: n.width, height: n.height },
                  data: {
                    text: n.text,
                    width: n.width,
                    height: n.height,
                    color: n.color,
                  },
                }
              : node,
          );
        }
        break;

      case 'delete':
        if (u.id) {
          newNodes = newNodes.filter((node) => node.id !== u.id);
          newEdges = newEdges.filter(
            (edge) => edge.source !== u.id && edge.target !== u.id,
          );
        }
        break;

      case 'add_edge':
        if (u.edge) {
          const e = u.edge;
          const newEdge: CanvasEdge = {
            id: e.id,
            source: e.fromNode,
            target: e.toNode,
            sourceHandle: `${e.fromSide}-source`,
            targetHandle: `${e.toSide}-target`,
            type: 'styled',
            data: {
              fromSide: e.fromSide,
              toSide: e.toSide,
            },
          };
          newEdges.push(newEdge);
        }
        break;

      case 'update_edge':
        if (u.edge) {
          const e = u.edge;
          newEdges = newEdges.map((edge) =>
            edge.id === e.id
              ? {
                  id: e.id,
                  source: e.fromNode,
                  target: e.toNode,
                  sourceHandle: `${e.fromSide}-source`,
                  targetHandle: `${e.toSide}-target`,
                  type: 'styled',
                  data: {
                    ...(edge.data ?? {}),
                    fromSide: e.fromSide,
                    toSide: e.toSide,
                    label: (edge.data as any)?.label, // or add label to StoredEdge if needed
                  },
                }
              : edge,
          );
        }
        break;

      case 'delete_edge':
        if (u.id) {
          newEdges = newEdges.filter((edge) => edge.id !== u.id);
        }
        break;

      default:
        // unknown op, ignore
        break;
    }
  }

  return { nodes: newNodes, edges: newEdges };
}

export function applyBackendBatchToClientStore(
  nodes: CanvasNode[],
  edges: CanvasEdge[],
  batch: BackendUpdateAction[],
): { nodes: CanvasNode[]; edges: CanvasEdge[] } {
  let newNodes = [...nodes];
  let newEdges = [...edges];

  for (const u of batch) {
    switch (u.action) {
      case 'add_node': {
        const n = u.node;
        const rfNode: CanvasNode = {
          id: n.id,
          type: 'text',
          position: { x: n.x ?? 0, y: n.y ?? 0 },
          style: { width: n.width ?? 150, height: n.height ?? 60 },
          data: {
            text: n.text ?? '',
            width: n.width ?? 150,
            height: n.height ?? 60,
            color: String(n.color ?? '0'),
          },
        };
        newNodes.push(rfNode);
        break;
      }

      case 'update_node': {
        const n = u.node;
        newNodes = newNodes.map((node) =>
          node.id === n.id
            ? {
                ...node,
                position: {
                  x: n.x ?? node.position.x,
                  y: n.y ?? node.position.y,
                },
                style: {
                  ...node.style,
                  width: n.width ?? (node.style?.width as number) ?? node.data.width,
                  height: n.height ?? (node.style?.height as number) ?? node.data.height,
                },
                data: {
                  ...node.data,
                  ...(n.text !== undefined ? { text: n.text } : {}),
                  ...(n.width !== undefined ? { width: n.width } : {}),
                  ...(n.height !== undefined ? { height: n.height } : {}),
                  ...(n.color !== undefined ? { color: String(n.color) } : {}),
                },
              }
            : node,
        );
        break;
      }

      case 'delete_node': {
        const nodeId = u.node.id;
        newNodes = newNodes.filter((node) => node.id !== nodeId);
        newEdges = newEdges.filter(
          (edge) => edge.source !== nodeId && edge.target !== nodeId,
        );
        break;
      }

      case 'add_edge': {
        const e = u.edge;
        const rfEdge: CanvasEdge = {
          id: e.id,
          source: e.fromNode,
          target: e.toNode,
          sourceHandle: `${e.fromSide ?? 'right'}-source`,
          targetHandle: `${e.toSide ?? 'left'}-target`,
          type: 'styled',
          data: {
            fromSide: e.fromSide ?? 'right',
            toSide: e.toSide ?? 'left',
          },
        };
        newEdges.push(rfEdge);
        break;
      }

      case 'update_edge': {
        const e = u.edge;
        newEdges = newEdges.map((edge) =>
          edge.id === e.id
            ? {
                ...edge,
                source: e.fromNode ?? edge.source,
                target: e.toNode ?? edge.target,
                sourceHandle: `${e.fromSide ?? 'right'}-source`,
                targetHandle: `${e.toSide ?? 'left'}-target`,
                data: {
                  ...(edge.data ?? {}),
                  fromSide: e.fromSide ?? (edge.data as any)?.fromSide ?? 'right',
                  toSide: e.toSide ?? (edge.data as any)?.toSide ?? 'left',
                },
              }
            : edge,
        );
        break;
      }

      case 'delete_edge': {
        const edgeId = u.edge_id;
        newEdges = newEdges.filter((edge) => edge.id !== edgeId);
        break;
      }

      default:
        break;
    }
  }

  return { nodes: newNodes, edges: newEdges };
}
