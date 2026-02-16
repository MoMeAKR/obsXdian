// src/components/command/SurgeonModal.tsx
import type { FC, ChangeEvent, FormEvent } from 'react';
import type { SurgeonTool } from '../../types/graph';

interface SurgeonModalProps {
  isOpen: boolean;
  tools: SurgeonTool[];
  selectedToolId: string | null;
  setSelectedToolId: (id: string | null) => void;
  instruction: string;
  setInstruction: (value: string) => void;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

const SurgeonModal: FC<SurgeonModalProps> = ({
  isOpen,
  tools,
  selectedToolId,
  setSelectedToolId,
  instruction,
  setInstruction,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const handleInstructionChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInstruction(e.target.value);
  };

  const handleToolChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedToolId(val || null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onConfirm();
  };

  const effectiveSelectedId =
    selectedToolId && tools.some((t) => t.id === selectedToolId)
      ? selectedToolId
      : tools[0]?.id ?? '';

  const currentTool = tools.find((t) => t.id === effectiveSelectedId) ?? null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="modal-header">
            <span>TheSurgeon Instruction</span>
            <button
              type="button"
              onClick={onCancel}
              className="modal-close-button"
            >
              ✕
            </button>
          </div>

          {/* Tool selector */}
          {tools.length > 0 && (
            <div
              style={{
                marginBottom: 8,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: 4,
              }}
            >
              <label
                style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--color-text-muted)',
                  textAlign: 'right',
                }}
              >
                Surgeon variant
              </label>
              <select
                value={effectiveSelectedId}
                onChange={handleToolChange}
                style={{
                  maxWidth: 260,
                  background: 'var(--color-bg-panel)',
                  color: 'var(--color-text-main)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-strong)',
                  padding: '4px 6px',
                  fontSize: 'var(--font-size-sm)',
                }}
              >
                {tools.map((tool) => (
                  <option key={tool.id} value={tool.id}>
                    {tool.name}
                  </option>
                ))}
              </select>
              {currentTool?.desc && (
                <div
                  style={{
                    maxWidth: 260,
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-muted)',
                    textAlign: 'right',
                  }}
                >
                  {currentTool.desc}
                </div>
              )}
            </div>
          )}

          {/* Instruction textarea */}
          <div
            style={{
              marginBottom: 6,
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-text-main)',
            }}
          >
            Instruction
          </div>
          <textarea
            autoFocus
            value={instruction}
            onChange={handleInstructionChange}
            rows={5}
            placeholder="Describe how you want the highlighted text to be transformed…"
            className="tool-textarea"
          />

          <div className="modal-footer">
            <button
              type="button"
              onClick={onCancel}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
            >
              Run TheSurgeon
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SurgeonModal;