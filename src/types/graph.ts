// src/types/graph.ts
import type { StoredNode, StoredEdge } from './canvas';

export type GraphOpType =
  | 'add'
  | 'delete'
  | 'update'
  | 'add_edge'
  | 'delete_edge'
  | 'update_edge';

export interface ReturnedImage {
  id: string;
  url: string;
}

export interface GraphUpdate {
  op: GraphOpType;
  id?: string;
  node?: StoredNode;
  edge?: StoredEdge;
  text?: string;
  color?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  label?: string;
}

export interface FeatureRequest {
  graph_id: string;
  selected_node_ids?: string[];
  extra?: Record<string, any>;
}

export interface FeatureResponse {
  updates?: GraphUpdate[];
  images?: ReturnedImage[];
  message?: string;
}

export interface LaToileTool {
  name: string;
  desc: string;
}

export interface LaToileToolsResponse {
  tools: LaToileTool[];
}

// For LaToile, nodes use `name` as the main text label and `desc` as explanatory text.
export interface LaToileTool {
  name: string;
  desc: string;
}

// For Engine, nodes use `desc` as the primary node content, with `name` as an identifier/label.
export interface EngineTool {
  name: string;
  desc: string;
  content?: string;  // NEW: actual text to put in the node
}

export interface EngineToolsResponse {
  tools: EngineTool[];
}

export interface SurgeonTool {
  id: string;
  name: string;
  desc?: string;
}

export interface SurgeonInstructionPayload {
  instruction: string;
  node_id: string;
  full_text: string;
  selected_text: string;
  selection_from: number; // character index in full_text
  selection_to: number;   // character index in full_text
  tool_id?: string | null;
}


