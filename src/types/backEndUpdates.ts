// src/types/backEndUpdate.ts

import type { StoredNode, StoredEdge } from './canvas';

export type BackendUpdateAction =
  | { action: 'add_node'; node: StoredNode }
  | { action: 'update_node'; node: Partial<StoredNode> & { id: string } }
  | { action: 'delete_node'; node: { id: string } }
  | { action: 'add_edge'; edge: StoredEdge }
  | { action: 'update_edge'; edge: Partial<StoredEdge> & { id: string } }
  | { action: 'delete_edge'; edge_id: string };

export interface UpdatesResponse {
  batches: BackendUpdateAction[][];
}
