// src/components/layout/TopBar.tsx
import type { FC, ChangeEvent } from 'react';

interface TopBarProps {
  vaultList: string[];
  currentCanvas: string;
  onSelectCanvas: (name: string) => void;
  newCanvasName: string;
  setNewCanvasName: (name: string) => void;
  onCreateCanvas: () => void;
}

const TopBar: FC<TopBarProps> = ({
  vaultList,
  currentCanvas,
  onSelectCanvas,
  newCanvasName,
  setNewCanvasName,
  onCreateCanvas,
}) => {
  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    onSelectCanvas(e.target.value);
  };

  const handleNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setNewCanvasName(e.target.value);
  };

  return (
    <div className="topbar">
      <span className="topbar-label">Canvas:</span>
      <select
        value={currentCanvas}
        onChange={handleSelectChange}
        className="topbar-select"
      >
        <option value="" disabled>
          Select a canvas…
        </option>
        {vaultList.map((file) => (
          <option key={file} value={file}>
            {file}
          </option>
        ))}
      </select>

      <div className="topbar-actions">
        <input
          value={newCanvasName}
          onChange={handleNameChange}
          placeholder="New canvas name"
          className="topbar-input"
        />
        <button
          onClick={onCreateCanvas}
          className="topbar-button"
        >
          New
        </button>
      </div>
    </div>
  );
};

export default TopBar;
