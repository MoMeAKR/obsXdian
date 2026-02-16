// src/components/layout/CanvasCreateModal.tsx
import type { FC, ChangeEvent, FormEvent, MouseEvent } from 'react';

interface CanvasCreateModalProps {
  isOpen: boolean;
  newCanvasName: string;
  setNewCanvasName: (value: string) => void;
  onCreate: () => Promise<void> | void;
  onClose: () => void;
}

const CanvasCreateModal: FC<CanvasCreateModalProps> = ({
  isOpen,
  newCanvasName,
  setNewCanvasName,
  onCreate,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleOverlayClick = () => {
    onClose();
  };

  const handleInnerClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setNewCanvasName(e.target.value);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onCreate();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
  <div className="modal modal--narrow" onClick={handleInnerClick}>
    <form onSubmit={handleSubmit}>
      <div className="modal-header">
        <span>Create new canvas</span>
        {/* optional close button here */}
      </div>

      <input
        autoFocus
        value={newCanvasName}
        onChange={handleChange}
        placeholder="Canvas name"
        className="input-text"
      />

      <div className="modal-footer">
        <button
          type="button"
          onClick={onClose}
          className="btn btn-outline"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary"
        >
          Create
        </button>
      </div>
    </form>
  </div>
</div>

  );
};

export default CanvasCreateModal;
