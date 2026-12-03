/**
 * PageHeader.tsx — the one title block every screen uses.
 *
 * Sits inside a `.page` column (globals.css), so every screen shares the same
 * side margin, title size and spacing. `action` sits to the right of the
 * title (e.g. "today" on the plan). `sticky` keeps it in view on long lists.
 */
import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  sticky?: boolean;
}

export function PageHeader({ title, subtitle, action, sticky = false }: PageHeaderProps) {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        padding: 'var(--space-8) 0 var(--space-5)',
        ...(sticky
          ? {
              position: 'sticky',
              top: 0,
              zIndex: 10,
              backgroundColor: 'var(--color-bg-page)',
            }
          : {}),
      }}
    >
      <div style={{ minWidth: 0 }}>
        <h1
          style={{
            fontFamily: 'var(--font-headline)',
            fontSize: '1.75rem',
            fontWeight: 700,
            color: 'var(--color-text-primary)',
            letterSpacing: '-0.02em',
            lineHeight: 1.15,
            margin: 0,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.9375rem',
              color: 'var(--color-text-secondary)',
              margin: 'var(--space-1) 0 0',
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </header>
  );
}
