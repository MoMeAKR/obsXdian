import { useEffect, useState, useCallback } from 'react';

type ThemeName = 'retro' | 'corporate';
const THEME_KEY = 'canvas_theme';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeName>('retro');

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_KEY) as ThemeName | null;
    const initial = stored === 'corporate' ? 'corporate' : 'retro';
    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
  }, []);

  const switchTheme = useCallback((next: ThemeName) => {
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem(THEME_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    switchTheme(theme === 'retro' ? 'corporate' : 'retro');
  }, [theme, switchTheme]);

  return { theme, switchTheme, toggleTheme };
}
