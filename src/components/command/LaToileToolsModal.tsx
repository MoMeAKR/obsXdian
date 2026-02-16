import type { FC, MouseEvent } from 'react';
import type { LaToileTool } from '../../types/graph';

interface LaToileToolsModalProps {
  isOpen: boolean;
  tools: LaToileTool[];
  onSelect: (tool: LaToileTool) => void;
  onClose: () => void;
}

const LaToileToolsModal: FC<LaToileToolsModalProps> = ({
  isOpen,
  tools,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleOverlayClick = () => {
    onClose();
  };

  const handleInnerClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  const handleItemClick =
    (tool: LaToileTool) => (e: MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      onSelect(tool);
    };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal" onClick={handleInnerClick}>
        <div className="modal-header">
          <span>LaToile Tools</span>
          <button
            type="button"
            onClick={onClose}
            className="modal-close-button"
          >
            ✕
          </button>
        </div>

        <div className="tool-list">
          {tools.length === 0 ? (
            <div className="tool-list-empty">No tools available.</div>
          ) : (
            tools.map((tool) => (
              <div
                key={tool.name}
                onClick={handleItemClick(tool)}
                className="tool-list-item"
              >
                <div className="tool-list-item-name">{tool.name}</div>
                {tool.desc && (
                  <div className="tool-list-item-desc">{tool.desc}</div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default LaToileToolsModal;