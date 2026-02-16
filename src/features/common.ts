// src/features/common.ts
import type {
  CanvasNode,
  CanvasEdge,
  CanvasDocument,
} from '../types/canvas';
import {
  loadCanvas,
  saveCanvasDebounced,
} from '../services/canvasApi';
import {
  storedToReactFlow,
  reactFlowToStored,
} from '../utils/transformStage';
import type { FeatureRequest, FeatureResponse } from '../types/graph';
import { API_BASE } from '../services/canvasApi';
// export const API_BASE = 'http://localhost:4000';
// export const API_BASE = '';

export async function runFeature(
  path: string,
  req: FeatureRequest,
): Promise<FeatureResponse> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  if (!res.ok) {
    throw new Error(`Feature request failed: ${res.status} ${res.statusText}`);
  }

  return (await res.json()) as FeatureResponse;
}

/**
 * Load a canvas document from backend and convert to React Flow nodes/edges.
 */
export async function loadCanvasAsReactFlow(
  canvasPath: string,
): Promise<{
  doc: CanvasDocument;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}> {
  const doc = await loadCanvas(canvasPath);
  const { nodes, edges } = storedToReactFlow(doc);
  return { doc, nodes, edges };
}

/**
 * Save the current React Flow state back to the backend (debounced).
 */
export function saveReactFlowCanvasDebounced(
  canvasPath: string,
  rfNodes: CanvasNode[],
  rfEdges: CanvasEdge[],
  version?: number | string | null,
): void {
  const { nodes: storedNodes, edges: storedEdges } = reactFlowToStored(
    rfNodes,
    rfEdges,
  );
  saveCanvasDebounced(canvasPath, storedNodes, storedEdges, version);
}