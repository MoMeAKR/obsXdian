// src/components/canvas/StyledEdge.tsx
import type { FC } from 'react';
import {
  BaseEdge,
  getBezierPath,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';

export type EdgeStyleMode = 'orthogonal' | 'bezier';

interface StyledEdgeProps extends EdgeProps {
  styleMode?: EdgeStyleMode;
}

const StyledEdge: FC<StyledEdgeProps> = (props) => {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style,
    styleMode = 'bezier',
    data,
  } = props as any;

  const [edgePath] =
    styleMode === 'orthogonal'
      ? getSmoothStepPath({
          sourceX,
          sourceY,
          targetX,
          targetY,
          sourcePosition,
          targetPosition,
        })
      : getBezierPath({
          sourceX,
          sourceY,
          targetX,
          targetY,
          sourcePosition,
          targetPosition,
        });

  // Use per-edge color if present; otherwise token‑based default
  const strokeColor: string =
    data?.color ?? 'var(--color-border-light)';

  return (
    <>
      <svg width="0" height="0">
        <defs>
          <marker
            id="styled-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="8"
            markerHeight="8"
            orient="auto"
          >
            <path
              d="M 0 0 L 10 5 L 0 10 z"
              className="styled-edge-arrow"
              style={{ fill: strokeColor }}
            />
          </marker>
        </defs>
      </svg>

      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd="url(#styled-arrow)"
        className="styled-edge"
        style={{
          ...(style || {}),
          stroke: strokeColor,
          strokeWidth: 1.5,
        }}
      />
    </>
  );
};

export default StyledEdge;
