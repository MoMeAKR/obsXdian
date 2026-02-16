// src/components/command/ToolsModal.tsx
import type { FC, MouseEvent } from 'react';
import { useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

interface Tool {
  name: string;
  desc: string;
}

interface ToolsModalProps {
  isOpen: boolean;
  title: string;
  tools: Tool[];
  onSelect: (tool: Tool) => void | Promise<void>;
  onClose: () => void;
}

const ToolsModal: FC<ToolsModalProps> = ({
  isOpen,
  title,
  tools,
  onSelect,
  onClose,
}) => {
  // All hooks at the top, unconditionally:
  const [expandedToolName, setExpandedToolName] = useState<string | null>(null);
  const [lastTapToolName, setLastTapToolName] = useState<string | null>(null);

  const handleItemClick = useCallback(
    async (tool: Tool, event: MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();

      const isTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        // @ts-expect-error non-standard
        navigator.msMaxTouchPoints > 0;

      if (isTouch) {
        if (lastTapToolName !== tool.name) {
          setLastTapToolName(tool.name);
          setExpandedToolName(tool.name);
          return;
        }

        setLastTapToolName(null);
        setExpandedToolName(null);
        await onSelect(tool);
        return;
      }

      await onSelect(tool);
    },
    [lastTapToolName, onSelect],
  );

  // Early return AFTER all hooks
  if (!isOpen) return null;

  const handleOverlayClick = () => {
    onClose();
  };

  const handleInnerClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  const handleMouseEnter = (toolName: string) => {
    setExpandedToolName(toolName);
  };

  const handleMouseLeave = () => {
    setExpandedToolName(null);
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal" onClick={handleInnerClick}>
        <div className="modal-header">
          <span>{title}</span>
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
            tools.map((tool) => {
              const isExpanded = expandedToolName === tool.name;

              return (
                <div
                  key={tool.name}
                  className={
                    isExpanded
                      ? 'tool-list-item tool-list-item--expanded'
                      : 'tool-list-item'
                  }
                  onClick={(e) => void handleItemClick(tool, e)}
                  onMouseEnter={() => handleMouseEnter(tool.name)}
                  onMouseLeave={handleMouseLeave}
                >
                  <div className="tool-list-item-name">{tool.name}</div>

                  {isExpanded && tool.desc && (
                    <div className="tool-list-item-desc tool-list-item-desc--markdown">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        rehypePlugins={[rehypeRaw]}
                      >
                        {tool.desc}
                      </ReactMarkdown>
                    </div>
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

export default ToolsModal;
export type { Tool };
