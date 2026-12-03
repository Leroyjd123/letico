'use client';
/**
 * TodayCard.tsx
 *
 * Shows the day label, progress bar, mark-day-complete button, and
 * previous/next day navigation (any day can be read ahead or backfilled).
 * A solid panel in the hero colour: the one committed colour surface.
 * On completion: button → check icon + "day N complete" text.
 * Transition is opacity 200ms only — no bounce, no spring.
 * All colours via CSS custom properties.
 */
import { type CSSProperties } from 'react';
import Link from 'next/link';
import { ProgressBar } from '../ui/ProgressBar';
import { Button } from '../ui/Button';

interface TodayCardProps {
  dayNumber: number;
  totalDays: number;
  label: string;
  completionPct: number;
  isComplete: boolean;
  isToday: boolean;
  /** href builder for another day, e.g. n => `/read?day=${n}` */
  dayHref: (dayNumber: number) => string;
  todayHref: string;
  onMarkDayComplete: () => void;
}

const navLinkStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '2.75rem',
  height: '2.75rem',
  borderRadius: 'var(--radius-full)',
  color: 'var(--color-hero-fg)',
  textDecoration: 'none',
};

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5'}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TodayCard({
  dayNumber,
  totalDays,
  label,
  completionPct,
  isComplete,
  isToday,
  dayHref,
  todayHref,
  onMarkDayComplete,
}: TodayCardProps) {
  const cardStyle: CSSProperties = {
    backgroundColor: 'var(--color-hero-bg)',
    color: 'var(--color-hero-fg)',
    borderRadius: 'var(--radius-xl)',
    padding: 'var(--space-5) var(--space-6) var(--space-6)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--space-5)',
  };
  const pct = Math.round(completionPct);

  return (
    <div style={cardStyle} role="region" aria-label={`day ${dayNumber} reading`}>
      <div>
        {/* Day position + previous / next day */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          <p
            style={{
              fontFamily: 'var(--font-headline)',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: 'var(--color-hero-muted)',
              fontVariantNumeric: 'tabular-nums',
              margin: 0,
            }}
          >
            day {dayNumber} of {totalDays}
            {isToday ? (
              ' · today'
            ) : (
              <>
                {' · '}
                <Link href={todayHref} style={{ color: 'var(--color-hero-fg)', textDecoration: 'underline', textUnderlineOffset: '0.2em' }}>
                  back to today
                </Link>
              </>
            )}
          </p>
          <nav aria-label="change day" style={{ display: 'flex', flexShrink: 0, marginRight: 'calc(-1 * var(--space-3))' }}>
            {dayNumber > 1 && (
              <Link href={dayHref(dayNumber - 1)} style={navLinkStyle} aria-label={`previous day (day ${dayNumber - 1})`}>
                <Chevron direction="left" />
              </Link>
            )}
            {dayNumber < totalDays && (
              <Link href={dayHref(dayNumber + 1)} style={navLinkStyle} aria-label={`next day (day ${dayNumber + 1})`}>
                <Chevron direction="right" />
              </Link>
            )}
          </nav>
        </div>

        <h2
          style={{
            fontFamily: 'var(--font-headline)',
            fontSize: '2rem',
            fontWeight: 700,
            color: 'var(--color-hero-fg)',
            margin: 'var(--space-2) 0 0',
            lineHeight: 1.1,
            letterSpacing: '-0.025em',
            textWrap: 'balance',
          }}
        >
          {label}
        </h2>
      </div>

      {/* Progress */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <ProgressBar
          value={completionPct}
          label={`${pct}% of this day read`}
          height={6}
          trackColor="var(--color-hero-track)"
          fillColor="var(--color-hero-fg)"
        />
        <span
          aria-hidden="true"
          style={{
            fontFamily: 'var(--font-headline)',
            fontSize: '0.875rem',
            fontWeight: 600,
            color: 'var(--color-hero-muted)',
            fontVariantNumeric: 'tabular-nums',
            minWidth: '2.75rem',
            textAlign: 'right',
          }}
        >
          {pct}%
        </span>
      </div>

      {/* Action area */}
      <div style={{ transition: `opacity var(--duration-base) var(--easing-standard)` }}>
        {isComplete ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              color: 'var(--color-hero-fg)',
              fontFamily: 'var(--font-headline)',
              fontSize: '1rem',
              fontWeight: 600,
              minHeight: '3rem',
            }}
            aria-live="polite"
          >
            <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="10" fill="var(--color-hero-fg)" />
              <path
                d="M6 10l3 3 5-5"
                stroke="var(--color-hero-bg)"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            day {dayNumber} complete
          </div>
        ) : (
          <Button variant="inverse" size="md" onClick={onMarkDayComplete} fullWidth>
            mark day {dayNumber} complete
          </Button>
        )}
      </div>
    </div>
  );
}
