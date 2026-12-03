'use client';
/**
 * useTheme — the reader's theme choice and the theme on screen.
 *
 * 'auto' (the default, shown as "match device") follows the system's light /
 * dark setting and keeps following it while the app is open. Light is the
 * stylesheet's default; dark and sepia are set as html[data-theme]. The
 * inline script in app/layout.tsx applies the same rule before first paint,
 * so there is no flash of the wrong theme.
 */
import { useState, useEffect } from 'react';

export type Theme = 'auto' | 'light' | 'dark' | 'sepia';
const STORAGE_KEY = 'lectio_theme';

const THEMES: readonly Theme[] = ['auto', 'light', 'dark', 'sepia'];
const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Saved theme, or 'auto'. Storage may be blocked — never throws. */
function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(stored as Theme) ? (stored as Theme) : 'auto';
  } catch {
    return 'auto';
  }
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(DARK_QUERY).matches;
}

function applyTheme(theme: Theme) {
  const shown = theme === 'auto' ? (systemPrefersDark() ? 'dark' : 'light') : theme;
  if (shown === 'light') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.dataset['theme'] = shown;
  }
}

export function useTheme(): { theme: Theme; setTheme: (t: Theme) => void } {
  const [theme, setThemeState] = useState<Theme>('auto');

  useEffect(() => {
    const initial = readStoredTheme();
    setThemeState(initial);
    applyTheme(initial);
  }, []);

  // While on "match device", follow the system switching light / dark.
  useEffect(() => {
    if (theme !== 'auto') return;
    const media = window.matchMedia?.(DARK_QUERY);
    if (!media) return;
    const onChange = () => applyTheme('auto');
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, [theme]);

  function setTheme(t: Theme) {
    setThemeState(t);
    try {
      if (t === 'auto') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, t);
    } catch {
      // storage blocked — the theme applies for this visit only
    }
    applyTheme(t);
  }

  return { theme, setTheme };
}
