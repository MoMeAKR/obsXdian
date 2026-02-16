// src/hooks/useCommandPalette.ts
import { useState, useEffect, useCallback, useMemo } from 'react';

const MAX_HISTORY = 10;

// List of “known” commands to suggest.
// You can extend this as you add more features.
const KNOWN_COMMANDS = [
  'add node',
  'edge style orthogonal',
  'edge style bezier',
  'toggle edge style',
  'execute latoile',
  'latoile tools',
  'execute engine',
  'engine tools',
  'engine display',
  'execute codeartist',
  'codeartist display',
  'codeartist tools',
  'codeartist execute code',  // NEW
  'select canvas',
  'create canvas',
  'surgeon',
  'theme retro',
  'theme corporate',
  'toggle theme',

];

export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');

  const [history, setHistory] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setInput('');
    setSelectedIndex(0);
  }, []);

  const openWithCommand = useCallback((cmd: string) => {
    setIsOpen(true);
    setInput(cmd);
    setSelectedIndex(0);
  }, [setInput]);

  // Suggestions: filter both KNOWN_COMMANDS and history
  const suggestions = useMemo(() => {
    const trimmed = input.trim().toLowerCase();

    const base = [
      ...new Set([...history, ...KNOWN_COMMANDS]), // de‑dup
    ];

    if (!trimmed) {
      // If nothing typed: show last used commands first
      // then the remaining known commands.
      return base.slice(0, MAX_HISTORY);
    }

    return base
      .filter((cmd) => cmd.toLowerCase().includes(trimmed))
      .slice(0, MAX_HISTORY);
  }, [input, history]);

  // Call this from App when a command was successfully executed
  const registerCommand = useCallback((cmd: string) => {
    setHistory((prev) => {
      const newList = [cmd, ...prev.filter((c) => c !== cmd)];
      return newList.slice(0, MAX_HISTORY);
    });
  }, []);

  // When input changes, reset selection
  const setInputAndResetSelection = useCallback((value: string) => {
    setInput(value);
    setSelectedIndex(0);
  }, []);

  return {
    isOpen,
    setIsOpen,
    input,
    setInput: setInputAndResetSelection,
    close,

    history,
    suggestions,
    selectedIndex,
    setSelectedIndex,
    registerCommand,
    openWithCommand, // <-- new
  };
}