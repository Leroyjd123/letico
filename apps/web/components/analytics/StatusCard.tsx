/**
 * StatusCard.tsx — the journey screen's summary panel.
 *
 * Leads with where the reader stands against their plan, as a sentence (the
 * screen's first h2), with the figures that back it underneath (children:
 * StatCards). Same green panel as the reading screen's day, so "where am I"
 * looks the same on both screens.
 *
 * Wording rules: never "you're behind" on its own, never "you missed".
 */
import type { ReactNode } from 'react';

interface StatusCardProps {
  /** Whole plan days ahead (+) or behind (−); 0 = on track; null = no plan date. */
  aheadBehindDays: number | null;
  /** Share of the whole plan read, 0–100 — the lead when there's no plan date */
  completionPct: number;
  children?: ReactNode;
}

export function statusFor(days: number): string {
  if (days === 0) return "you're right on track with your reading intention";
  const n = Math.abs(days);
  const unit = n === 1 ? 'day' : 'days';
  return days > 0
    ? `currently ${n} ${unit} ahead of your reading intention`
    : `currently ${n} ${unit} behind your reading intention`;
}

export function StatusCard({ aheadBehindDays, completionPct, children }: StatusCardProps) {
  const lead =
    aheadBehindDays === null
      ? `${Math.round(completionPct)}% of your plan read so far`
      : statusFor(aheadBehindDays);

  return (
    <section
      aria-labelledby="journey-status"
      style={{
        backgroundColor: 'var(--color-hero-bg)',
        color: 'var(--color-hero-fg)',
        borderRadius: 'var(--radius-xl)',
        padding: 'var(--space-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
      }}
    >
      <h2
        id="journey-status"
        style={{
          fontFamily: 'var(--font-headline)',
          fontSize: '1.5rem',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          lineHeight: 1.2,
          textWrap: 'balance',
          margin: 0,
        }}
      >
        {lead}
      </h2>
      {children && (
        <div
          style={{
            // the figures size themselves from this row's width
            containerType: 'inline-size',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 'var(--space-4)',
            paddingTop: 'var(--space-5)',
            borderTop: '1px solid var(--color-hero-track)',
          }}
        >
          {children}
        </div>
      )}
    </section>
  );
}
