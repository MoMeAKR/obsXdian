// src/components/layout/CanvasSelectModal.tsx
import type { FC, MouseEvent } from 'react';

interface CanvasSelectModalProps {
  isOpen: boolean;
  vaultList: string[];
  currentCanvas: string;
  onSelectCanvas: (name: string) => void;
  onClose: () => void;
}

const CanvasSelectModal: FC<CanvasSelectModalProps> = ({
  isOpen,
  vaultList,
  currentCanvas,
  onSelectCanvas,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleOverlayClick = () => {
    onClose();
  };

  const handleInnerClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  const handleItemClick = (name: string) => (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onSelectCanvas(name);
  };

  return (
    <div
      className="canvas-select-modal-overlay"
      onClick={handleOverlayClick}
    >
      <div
        className="canvas-select-modal"
        onClick={handleInnerClick}
      >
        <div className="canvas-select-modal__header">
          <span>Select a canvas</span>
          <button
            type="button"
            onClick={onClose}
            className="canvas-select-modal__close-btn"
          >
            ✕
          </button>
        </div>

        <div className="canvas-select-modal__list">
          {vaultList.length === 0 ? (
            <div className="canvas-select-modal__empty">
              No canvases found.
            </div>
          ) : (
            vaultList.map((file) => {
              const selected = file === currentCanvas;
              return (
                <div
                  key={file}
                  onClick={handleItemClick(file)}
                  className={
                    selected
                      ? 'canvas-select-modal__item canvas-select-modal__item--selected'
                      : 'canvas-select-modal__item'
                  }
                >
                  <span>{file}</span>
                  {selected && (
                    <span className="canvas-select-modal__item-current">
                      current
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default CanvasSelectModal;
