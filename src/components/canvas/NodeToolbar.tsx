// src/components/canvas/NodeToolbar.tsx
import type { FC, ReactNode } from 'react';
import type { CanvasNode } from '../../types/canvas';

export interface ToolbarButton {
  icon: ReactNode;
  label?: string;
  tooltip?: string;
  mode?: 'single' | 'group';
  submenuDirection?: 'horizontal' | 'vertical';
  callback?: () => void;
  submenu?: {
    icon: ReactNode;
    label?: string;
    tooltip?: string;
    callback: () => void;
  }[];
}

interface NodeToolbarProps {
  node: CanvasNode;
  buttonsTop: ToolbarButton[];
  buttonsBottom?: ToolbarButton[];
  containerRect: DOMRect;
  viewport: { x: number; y: number; zoom: number };
}

const NodeToolbar: FC<NodeToolbarProps> = ({
  node,
  buttonsTop,
  buttonsBottom = [],
  containerRect,
  viewport,
}) => {
  // Approximate node width/height
  const nodeWidth =
    (node.width as number | undefined) ??
    (node.style?.width as number | undefined) ??
    (node.data as any)?.width ??
    150;

  const nodeHeight =
    (node.height as number | undefined) ??
    (node.style?.height as number | undefined) ??
    (node.data as any)?.height ??
    60;

  // Graph-space center/top/bottom of the node
  const centerX = node.position.x + nodeWidth / 2;
  const topY = node.position.y;
  const bottomY = node.position.y + nodeHeight;

  const { x: vx, y: vy, zoom } = viewport;

  // Graph → screen
  const centerScreenX = centerX * zoom + vx;
  const topScreenY = topY * zoom + vy;
  const bottomScreenY = bottomY * zoom + vy;

  // Screen → container local
  const left = centerScreenX - containerRect.left;
  const topTop = topScreenY - containerRect.top - 6;
  const topBottom = bottomScreenY - containerRect.top + 6;

  return (
    <>
      {buttonsTop.length > 0 && (
        <div
          className="node-toolbar node-toolbar--top"
          style={{ left, top: topTop }}
        >
          {buttonsTop.map((btn, idx) => (
            <ToolbarButtonGroup key={idx} button={btn} />
          ))}
        </div>
      )}

      {buttonsBottom.length > 0 && (
        <div
          className="node-toolbar node-toolbar--bottom"
          style={{ left, top: topBottom }}
        >
          {buttonsBottom.map((btn, idx) => (
            <ToolbarButtonGroup key={idx} button={btn} />
          ))}
        </div>
      )}
    </>
  );
};

import { useState } from 'react';

const ToolbarButtonGroup: FC<{ button: ToolbarButton }> = ({ button }) => {
  const {
    icon,
    label,
    tooltip,
    mode = 'single',
    submenu,
    submenuDirection = 'horizontal',
    callback,
  } = button;

  const [isOpen, setIsOpen] = useState(false);

  // Single button (no submenu)
  if (mode === 'single' || !submenu || submenu.length === 0) {
    return (
      <div className="node-toolbar__item">
        <button
          type="button"
          className="node-toolbar__button"
          title={tooltip}
          onClick={callback}
        >
          <span className="node-toolbar__icon">{icon}</span>
          {label && <span className="node-toolbar__label">{label}</span>}
        </button>
      </div>
    );
  }

  // Collapsible submenu group
  return (
    <div className="node-toolbar__item">
      <button
        type="button"
        className={
          isOpen
            ? 'node-toolbar__button node-toolbar__button--active-group'
            : 'node-toolbar__button'
        }
        title={tooltip}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="node-toolbar__icon">{icon}</span>
        {label && <span className="node-toolbar__label">{label}</span>}
        <span className="node-toolbar__caret">▾</span>
      </button>

      {isOpen && (
        <div
          className={
            submenuDirection === 'vertical'
              ? 'node-toolbar__submenu node-toolbar__submenu--vertical'
              : 'node-toolbar__submenu node-toolbar__submenu--horizontal'
          }
        >
          {submenu.map((item, idx) => (
            <button
              key={idx}
              type="button"
              className="node-toolbar__submenu-button"
              title={item.tooltip}
              onClick={item.callback}
            >
              <span className="node-toolbar__icon">{item.icon}</span>
              {item.label && (
                <span className="node-toolbar__label">{item.label}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default NodeToolbar;
