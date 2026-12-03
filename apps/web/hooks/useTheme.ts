'use client';
import { useState, useEffect } from 'react';

export type Theme = 'light' | 'dark' | 'sepia';
const STORAGE_KEY = 'lectio_theme';

const THEMES: readonly Theme[] = ['light', 'dark', 'sepia'];

/** Saved theme, or 'light'. Storage may be blocked — never throws. */
function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(stored as Theme) ? (stored as Theme) : 'light';
  } catch {
    return 'light';
  }
}

export function useTheme(): { theme: Theme; setTheme: (t: Theme) => void } {
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    const initial = readStoredTheme();
    setThemeState(initial);
    if (initial === 'light') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.dataset['theme'] = initial;
    }
  }, []);

  function setTheme(t: Theme) {
    setThemeState(t);
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {
      // storage blocked — the theme applies for this visit only
    }
    if (t === 'light') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.dataset['theme'] = t;
    }
  }

  return { theme, setTheme };
}
