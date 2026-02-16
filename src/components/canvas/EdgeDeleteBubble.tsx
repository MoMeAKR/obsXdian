// src/components/canvas/EdgeDeleteBubble.tsx
import type { FC, MouseEvent } from 'react';

interface EdgeDeleteBubbleProps {
  x: number;
  y: number;
  onDelete: () => void;
}

const EdgeDeleteBubble: FC<EdgeDeleteBubbleProps> = ({ x, y, onDelete }) => {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div
      className="edge-delete-bubble"
      style={{ left: x, top: y, position: 'absolute' }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="edge-delete-bubble__button"
        onClick={handleClick}
      >
        ✕
      </button>
    </div>
  );
};

export default EdgeDeleteBubble;
