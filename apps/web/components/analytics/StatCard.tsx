/**
 * StatCard.tsx — one figure in the journey summary: the value first, then
 * what it counts ("4,741 / verses read"). Plain text, not a heading — the
 * screen's outline is its sentences, not its numbers.
 *
 * Sits inside StatusCard's green panel and takes its text colour from it.
 */
interface StatCardProps {
  label: string;
  value: string | number;
}

const numberFormat = new Intl.NumberFormat();

export function StatCard({ label, value }: StatCardProps) {
  return (
    <div style={{ minWidth: 0 }}>
      <p
        style={{
          fontFamily: 'var(--font-headline)',
          // sized from the row's width (cqi), so "31,102" fits on a 320px phone
          fontSize: 'clamp(1.125rem, 7.5cqi, 1.625rem)',
          fontWeight: 700,
          letterSpacing: '-0.02em',
          lineHeight: 1.1,
          fontVariantNumeric: 'tabular-nums',
          color: 'var(--color-hero-fg)',
          margin: 0,
        }}
      >
        {typeof value === 'number' ? numberFormat.format(value) : value}
      </p>
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: '0.875rem',
          lineHeight: 1.3,
          color: 'var(--color-hero-muted)',
          margin: 'var(--space-1) 0 0',
        }}
      >
        {label}
      </p>
    </div>
  );
}
