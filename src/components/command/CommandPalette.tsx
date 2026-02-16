// src/components/command/CommandPalette.tsx
import type {
  FC,
  FormEvent,
  ChangeEvent,
  MouseEvent,
  KeyboardEvent,
} from 'react';

interface CommandPaletteProps {
  isOpen: boolean;
  input: string;
  setInput: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;

  // NEW:
  suggestions: string[];
  selectedIndex: number;
  setSelectedIndex: (idx: number) => void;
  onPickSuggestion: (cmd: string) => void;
}

const CommandPalette: FC<CommandPaletteProps> = ({
  isOpen,
  input,
  setInput,
  onSubmit,
  onClose,
  suggestions,
  selectedIndex,
  setSelectedIndex,
  onPickSuggestion,
}) => {
  if (!isOpen) return null;

  const handleOverlayClick = () => {
    onClose();
  };

  const handleInnerClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev === 0 ? suggestions.length - 1 : prev - 1,
      );
    }
  };

  const handleSuggestionClick = (cmd: string) => (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onPickSuggestion(cmd);
  };

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    onSubmit(e);
  };

  return (
    <div
      className="command-palette-overlay"
      onClick={handleOverlayClick}
    >
      <div
        className="command-palette-container"
        onClick={handleInnerClick}
      >
        <form onSubmit={handleFormSubmit}>
          <input
            autoFocus
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder='Type a command… (e.g. "add node")'
            className="command-palette-input"
          />
        </form>

        {/* suggestions list */}
        {suggestions.length > 0 && (
          <div className="command-palette-suggestions">
            {suggestions.map((cmd, idx) => (
              <div
                key={`${cmd}-${idx}`}
                onClick={handleSuggestionClick(cmd)}
                className={
                  idx === selectedIndex
                    ? 'command-palette-suggestion-item command-palette-suggestion-item--selected'
                    : 'command-palette-suggestion-item'
                }
              >
                {cmd}
              </div>
            ))}
          </div>
        )}

        <div className="command-palette-helper">
          Press Esc to close • Use ↑/↓ to navigate • Enter to run
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
