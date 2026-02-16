// src/components/canvas/NodeTextEditor.tsx
import type { FC, ChangeEvent, FormEvent } from 'react';

interface NodeTextEditorProps {
  isOpen: boolean;
  text: string;
  setText: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

const NodeTextEditor: FC<NodeTextEditorProps> = ({
  isOpen,
  text,
  setText,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm();
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal modal--narrow" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="node-text-editor-label">Edit node text</div>
          <textarea
            value={text}
            onChange={handleChange}
            rows={5}
            className="textarea"
          />
          <div className="modal-footer">
            <button
              type="button"
              onClick={onCancel}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NodeTextEditor;
