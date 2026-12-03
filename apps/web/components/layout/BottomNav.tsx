'use client';

/**
 * BottomNav.tsx — persistent bottom navigation bar.
 *
 * Uses next/link for client-side navigation: plain <a> tags reloaded the
 * whole app on every tab change, throwing away the query cache and auth state.
 * Respects the iPhone home-indicator safe area. Hidden on /login.
 * Icons are drawn SVG in one stroke weight; on wide screens the items stay
 * within the same column as the page content.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

const ICON_PROPS = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const NAV_ITEMS: NavItem[] = [
  {
    href: '/read',
    label: 'read',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M12 6.5C10.4 5.3 8.2 4.75 5.25 4.75H3.75v13.5h1.5c2.95 0 5.15.55 6.75 1.75 1.6-1.2 3.8-1.75 6.75-1.75h1.5V4.75h-1.5c-2.95 0-5.15.55-6.75 1.75Z" />
        <path d="M12 6.5V20" />
      </svg>
    ),
  },
  {
    href: '/plan',
    label: 'plan',
    icon: (
      <svg {...ICON_PROPS}>
        <rect x="3.75" y="5" width="16.5" height="15" rx="2.5" />
        <path d="M3.75 9.75h16.5M8 3v4M16 3v4M7.75 13.5h2.5M7.75 16.75h2.5M13.75 13.5h2.5" />
      </svg>
    ),
  },
  {
    href: '/journey',
    label: 'journey',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M4 4v16h16" />
        <path d="m7.5 15 3.5-4 3 2.5 5-6.5" />
      </svg>
    ),
  },
  {
    href: '/settings',
    label: 'settings',
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20" />
        <circle cx="15" cy="7.5" r="2.5" />
        <circle cx="9" cy="16.5" r="2.5" />
      </svg>
    ),
  },
];

const HIDDEN_ON = ['/login'];

export function BottomNav() {
  const pathname = usePathname() ?? '';
  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  return (
    <nav
      aria-label="main navigation"
      className="app-nav"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: 'calc(var(--nav-height) + env(safe-area-inset-bottom, 0px))',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        zIndex: 50,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'stretch', height: '100%', maxWidth: '36rem', margin: '0 auto' }}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.125rem',
                textDecoration: 'none',
                color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
                transition: 'color var(--duration-fast) var(--easing-standard)',
              }}
            >
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '3.5rem',
                  height: '1.75rem',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: isActive ? 'var(--color-primary-fixed)' : 'transparent',
                  transition: 'background-color var(--duration-base) var(--easing-standard)',
                }}
              >
                {item.icon}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-headline)',
                  fontSize: '0.75rem',
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
