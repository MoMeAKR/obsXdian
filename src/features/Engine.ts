// src/features/Engine.ts
// import { runFeature, API_BASE } from './common';
import { runFeature } from './common';
import { API_BASE } from '../services/canvasApi'
import type { FeatureResponse } from '../types/graph';
import type { EngineTool, EngineToolsResponse } from '../types/graph';

// Remove the local interface definition:
// export interface EngineTool { ... }

import type { StoredNode, StoredEdge } from '../types/canvas';

export async function runEngineFeature(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
  canvasContent?: { nodes: StoredNode[]; edges: StoredEdge[] };
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeIds, extra, canvasContent } = options;

  return runFeature('/AppEngine', {
    graph_id: graphId,
    selected_node_ids:
      selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
    extra,
    canvas_content: canvasContent,
  });
}

export async function runEngineDisplayFeature(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeIds, extra } = options;

  return runFeature('/AppEngine/display_nodes', {
    graph_id: graphId,
    selected_node_ids:
      selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
    extra,
  });
}

export async function fetchEngineTools(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<EngineToolsResponse> {
  const { graphId, selectedNodeIds, extra } = options;

  const res = await fetch(`${API_BASE}/AppEngine/get_tools`, {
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
    throw new Error(`Engine tools request failed: ${res.status} ${res.statusText}`);
  }

  return (await res.json()) as EngineToolsResponse;
}
