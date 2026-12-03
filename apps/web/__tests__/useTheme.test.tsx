'use client';

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useTheme } from '../hooks/useTheme';

function ThemeHarness() {
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <button onClick={() => setTheme('dark')}>dark</button>
      <button onClick={() => setTheme('light')}>light</button>
      <button onClick={() => setTheme('auto')}>auto</button>
    </div>
  );
}

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('hydrates the saved theme onto documentElement', async () => {
    localStorage.setItem('lectio_theme', 'dark');

    render(<ThemeHarness />);

    await waitFor(() => {
      expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });
  });

  it('removes the data-theme attribute when switching back to light', async () => {
    localStorage.setItem('lectio_theme', 'dark');

    render(<ThemeHarness />);

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    fireEvent.click(screen.getByRole('button', { name: 'light' }));

    await waitFor(() => {
      expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
      expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    });
  });

  it('matches the device by default, and goes back to it', async () => {
    const listeners: Array<() => void> = [];
    let dark = true;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('dark') && dark,
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;

    render(<ThemeHarness />);
    await waitFor(() => {
      expect(screen.getByTestId('theme-value')).toHaveTextContent('auto');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    // the device switches to light while the app is open
    dark = false;
    listeners.forEach((fn) => fn());
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'dark' }));
    expect(localStorage.getItem('lectio_theme')).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'auto' }));
    expect(localStorage.getItem('lectio_theme')).toBeNull();
    // @ts-expect-error — jsdom has no matchMedia; remove the stub
    delete window.matchMedia;
  });
});
