'use client';
/**
 * PlanDayRow.tsx
 *
 * One day in the plan list: its number, the passage, and how much of it is
 * read. All days are freely tappable — no locked, disabled, or dimmed states
 * (R2: read ahead or backfill freely).
 *
 * Four looks, so the list reads at a glance:
 * - read: a check
 * - started: a thin bar and its percentage
 * - earlier day not finished: "not read yet" in the accent colour — a plain
 *   fact, never "missed" (R4)
 * - today: a raised card with "today" under the passage
 * Min touch target: 44px height.
 */
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { ProgressBar } from '../ui/ProgressBar';

interface PlanDayRowProps {
  dayNumber: number;
  label: string;
  completionPct: number;
  isToday: boolean;
  offsetFromToday: number;
  /** Where the row navigates, e.g. /read?day=12 */
  href: string;
}

export function PlanDayRow({
  dayNumber,
  label,
  completionPct,
  isToday,
  offsetFromToday,
  href,
}: PlanDayRowProps) {
  const pct = Math.round(completionPct);
  const isRead = completionPct >= 100;
  const isStarted = completionPct > 0 && !isRead;
  const isBehind = offsetFromToday < 0 && !isRead;

  const note = isToday ? 'today' : isBehind && !isStarted ? 'not read yet' : null;
  const status = isRead
    ? 'read'
    : isStarted
      ? `${pct}% read`
      : isBehind
        ? 'not read yet'
        : 'not started';

  const containerStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-4)',
    padding: 'var(--space-3)',
    minHeight: '3.5rem',
    backgroundColor: isToday ? 'var(--color-bg-elevated)' : 'transparent',
    boxShadow: isToday ? 'var(--shadow-card)' : 'none',
    borderRadius: 'var(--radius-lg)',
    transition: 'background-color var(--duration-fast) var(--easing-standard)',
    userSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
    width: '100%',
    textDecoration: 'none',
    color: 'inherit',
  };

  return (
    <Link
      href={href}
      className="plan-day-row"
      style={containerStyle}
      aria-current={isToday ? 'date' : undefined}
      aria-label={`day ${dayNumber}, ${label}, ${isToday ? `today, ${status}` : status}`}
    >
      {/* Day number */}
      <span
        aria-hidden="true"
        style={{
          fontFamily: 'var(--font-headline)',
          fontSize: '0.9375rem',
          fontWeight: isToday ? 700 : 600,
          fontVariantNumeric: 'tabular-nums',
          color: isToday ? 'var(--color-primary)' : 'var(--color-text-muted)',
          minWidth: '2rem',
          flexShrink: 0,
        }}
      >
        {dayNumber}
      </span>

      {/* Passage, then a note or the bar */}
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
        <span
          style={{
            fontFamily: 'var(--font-headline)',
            fontSize: '1rem',
            fontWeight: isToday ? 700 : 500,
            color: 'var(--color-text-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
        {isStarted && <ProgressBar value={completionPct} label={`${pct}% read`} height={3} />}
        {note && (
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: isToday ? 'var(--color-primary)' : 'var(--color-tertiary)',
            }}
          >
            {note}
          </span>
        )}
      </span>

      {/* Status */}
      <span
        aria-hidden="true"
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          minWidth: '2.25rem',
          flexShrink: 0,
          fontFamily: 'var(--font-headline)',
          fontSize: '0.8125rem',
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          color: isBehind ? 'var(--color-tertiary)' : 'var(--color-text-secondary)',
        }}
      >
        {isRead ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        ) : isStarted ? (
          `${pct}%`
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9.5 6 6 6-6 6" />
          </svg>
        )}
      </span>
    </Link>
  );
}
