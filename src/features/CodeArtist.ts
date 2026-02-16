// src/features/CodeArtist.ts
// import { runFeature, API_BASE } from './common';
import { runFeature } from './common';
import { API_BASE } from '../services/canvasApi';
import type { FeatureResponse } from '../types/graph';
import type { StoredNode, StoredEdge } from '../types/canvas';
import type { EngineTool, EngineToolsResponse } from '../types/graph';

/**
 * Run CodeArtist on the current graph.
 * Backend route: /cOdEaRtIsT
 */
export async function runCodeArtistFeature(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
  canvasContent?: { nodes: StoredNode[]; edges: StoredEdge[] };
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeIds, extra, canvasContent } = options;

  return runFeature('/cOdEaRtIsT', {
    graph_id: graphId,
    selected_node_ids:
      selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
    extra,
    canvas_content: canvasContent,
  } as any);
}

// NEW: display route wrapper
export async function runCodeArtistDisplayFeature(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeIds, extra } = options;

  return runFeature('/cOdEaRtIsT/do_display', {
    graph_id: graphId,
    selected_node_ids:
      selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
    extra,
  });
}

export async function fetchCodeArtistTools(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<EngineToolsResponse> {
  const { graphId, selectedNodeIds, extra } = options;

  const res = await fetch(`${API_BASE}/cOdEaRtIsT/get_tools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      graph_id: graphId,
      selected_node_ids:
        selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
      extra,
    }),
  });

  if (!res.ok) {
    throw new Error(`CodeArtist tools request failed: ${res.status} ${res.statusText}`);
  }

  return (await res.json()) as EngineToolsResponse;
}

// NEW: execute_code endpoint
export async function runCodeArtistExecuteCodeFeature(options: {
  graphId: string;
  selectedNodeIds?: string[];
  query: string;
  extra?: Record<string, any>;
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeIds, query, extra } = options;

  // We can reuse runFeature; backend expects graph_id, selected_node_ids, query.
  return runFeature('/cOdEaRtIsT/execute_code', {
    graph_id: graphId,
    selected_node_ids:
      selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
    query,
    extra,
  } as any);
}
