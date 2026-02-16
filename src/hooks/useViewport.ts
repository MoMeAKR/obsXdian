// src/hooks/useViewport.ts
import { useStore } from '@xyflow/react';

export function useViewport() {
  return useStore((state) => {
    const [x, y, zoom] = state.transform;
    return { x, y, zoom };
  });
}
