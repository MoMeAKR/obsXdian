// src/types/canvas.ts
import type { Node, Edge } from '@xyflow/react';

export type NodeType = 'text';
export type Side = 'left' | 'right' | 'top' | 'bottom';

// The raw node shape stored in JSON
export interface StoredNode {
  id: string;
  type: NodeType;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

// The raw edge shape stored in JSON
export interface StoredEdge {
  id: string;
  fromNode: string;
  toNode: string;
  fromSide: Side;
  toSide: Side;
  color?: string; 
}

// React Flow data payloads
export interface NodeData {
  text: string;
  width: number;
  height: number;
  color: string;
  [key: string]: unknown;
}

export interface EdgeData {
  fromSide: Side;
  toSide: Side;
  color?: string; 
  [key: string]: unknown;
}

// React Flow node/edge types
export type CanvasNode = Node<NodeData>;
export type CanvasEdge = Edge<EdgeData>;

// FLAT structure from/to backend (Replaces Stage)
export interface CanvasDocument {
  nodes: StoredNode[];
  edges: StoredEdge[];
  version: number | string;
}