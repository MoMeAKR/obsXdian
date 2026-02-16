// src/features/Surgeon.ts
// import { runFeature, API_BASE } from './common';
import { runFeature  } from './common';
import { API_BASE } from '../services/canvasApi';
import type { FeatureResponse } from '../types/graph';
import type { SurgeonTool, SurgeonInstructionPayload } from '../types/graph';

export async function fetchSurgeonTools(options: {
  graphId: string;
  selectedNodeIds?: string[];
  extra?: Record<string, any>;
}): Promise<{ tools: SurgeonTool[] }> {
  const { graphId, selectedNodeIds, extra } = options;

  const res = await fetch(`${API_BASE}/surgeon/available_tools`, {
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
    throw new Error(`Surgeon tools request failed: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();

  let tools: SurgeonTool[] = [];
  if (Array.isArray(json)) {
    tools = json.map((t: any) => ({
      id: t.id ?? t.name ?? String(t),
      name: t.name ?? String(t),
      desc: t.desc ?? t.description ?? '',
    }));
  } else if (json && Array.isArray(json.tools)) {
    tools = json.tools.map((t: any) => ({
      id: t.id ?? t.name ?? String(t),
      name: t.name ?? String(t),
      desc: t.desc ?? t.description ?? '',
    }));
  }

  return { tools };
}

export async function runSurgeonFeature(options: {
  graphId: string;
  selectedNodeId: string;
  payload: SurgeonInstructionPayload;
  extra?: Record<string, any>;
}): Promise<FeatureResponse> {
  const { graphId, selectedNodeId, payload, extra } = options;

  return runFeature('/Surgeon/basic', {
    graph_id: graphId,
    selected_node_ids: [selectedNodeId],
    extra: {
      ...(extra ?? {}),
      tool_id: payload.tool_id,          // e.g. "simple_query"
      node_id: payload.node_id,
      full_text: payload.full_text,
      selected_text: payload.selected_text,
      instruction: payload.instruction,
      selection_from: payload.selection_from,
      selection_to: payload.selection_to,
    },
  } as any);
}
