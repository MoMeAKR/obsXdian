// src/components/command/CodeExecModal.tsx
import type { FC, ChangeEvent, FormEvent } from 'react';

interface CodeExecModalProps {
  isOpen: boolean;
  title?: string;
  placeholder?: string;
  query: string;
  setQuery: (value: string) => void;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

const CodeExecModal: FC<CodeExecModalProps> = ({
  isOpen,
  title = 'Execute Code',
  placeholder = 'Enter test / command…',
  query,
  setQuery,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setQuery(e.target.value);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onConfirm();
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="modal-header">
            <span>{title}</span>
            <button
              type="button"
              onClick={onCancel}
              className="modal-close-button"
            >
              ✕
            </button>
          </div>

          <textarea
            autoFocus
            value={query}
            onChange={handleChange}
            rows={4}
            placeholder={placeholder}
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
              Run
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CodeExecModal;