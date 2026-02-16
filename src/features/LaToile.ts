// src/features/LaToile.ts
// import { runFeature, API_BASE } from './common';
import { runFeature } from './common';
import { API_BASE } from '../services/canvasApi'
import type { FeatureResponse, LaToileToolsResponse } from '../types/graph';

export async function runLaToileFeature(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeIds, extra } = options;

  return runFeature('/LaToile', {
    graph_id: graphId,
    selected_node_ids:
      selectedNodeIds && selectedNodeIds.length > 0 ? selectedNodeIds : undefined,
    extra,
  });
}

export async function fetchLaToileTools(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<LaToileToolsResponse> {
  const { graphId, selectedNodeIds, extra } = options;

  const res = await fetch(`${API_BASE}/LaToile/all_tools_heuristics`, {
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
    throw new Error(`LaToile tools request failed: ${res.status} ${res.statusText}`);
  }

  return (await res.json()) as LaToileToolsResponse;
}

