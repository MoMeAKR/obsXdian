// src/services/canvasApi.ts
import type { CanvasDocument, StoredNode, StoredEdge } from '../types/canvas';

export const API_BASE = 'http://localhost:4000';
// const API_BASE = '';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

interface VaultResponse {
  ok: boolean;
  canvases: string[];
}

interface CreateCanvasResponse {
  ok: boolean;
  error?: string;
}

export async function loadVaultList(): Promise<string[]> {
  try {
    const data = await fetchJSON<VaultResponse>(`${API_BASE}/api/vault`);
    return data.canvases ?? [];
  } catch (err) {
    console.error('Error loading vault list:', err);
    return [];
  }
}

export async function loadCanvas(name: string): Promise<CanvasDocument> {
  if (!name) {
    return { nodes: [], edges: [], version: 0 };
  }

  try {
    const data = await fetchJSON<CanvasDocument>(
      `${API_BASE}/api/canvas/${encodeURIComponent(name)}`,
    );

    return {
      nodes: Array.isArray(data.nodes) ? data.nodes : [],
      edges: Array.isArray(data.edges) ? data.edges : [],
      version: data.version ?? 0,
    };
  } catch (err) {
    console.error('Error loading canvas:', err);
    return { nodes: [], edges: [], version: 0 };
  }
}

// debounced save
let saveTimeout: number | null = null;

export function saveCanvasDebounced(
  name: string,
  nodes: StoredNode[],
  edges: StoredEdge[],
  version?: number | string | null,
): void {
  if (!name) return;

  if (saveTimeout !== null) {
    window.clearTimeout(saveTimeout);
  }

  saveTimeout = window.setTimeout(async () => {
    try {
      await fetchJSON<CreateCanvasResponse>(
        `${API_BASE}/api/canvas/${encodeURIComponent(name)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nodes,
            edges,
            version,
          }),
        },
      );
      console.log(`[API] Saved ${nodes.length} nodes to ${name}`);
    } catch (err) {
      console.error('Error saving canvas:', err);
    }
  }, 500);
}

export async function createCanvas(name: string): Promise<string> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Missing canvas name');

  await fetchJSON<CreateCanvasResponse>(`${API_BASE}/api/canvas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: trimmed }),
  });

  const filename = trimmed.endsWith('.canvas') ? trimmed : `${trimmed}.canvas`;
  return filename;
}
