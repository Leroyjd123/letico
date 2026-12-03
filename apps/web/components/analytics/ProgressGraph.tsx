'use client';
/**
 * ProgressGraph.tsx — verses read on each of the last few days, as bars.
 *
 * One hue on one baseline; each bar is at most 24px wide with a rounded top.
 * Values are labelled sparingly: the best day by default, or whichever day is
 * tapped, hovered or focused. Each day is a button that says its day and
 * count, so the numbers are there for screen readers and keyboards too.
 */
import { useState } from 'react';
import type { DailyCount } from '@lectio/types';
import { localDateString } from '../../lib/dates';

interface ProgressGraphProps {
  data: DailyCount[];
}

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const PLOT_HEIGHT = 112; // px — fixed, so the graph doesn't grow with the screen width
const LABEL_ROOM = 24; // px above the tallest bar for its value

const numberFormat = new Intl.NumberFormat();

export function ProgressGraph({ data }: ProgressGraphProps) {
  const [selected, setSelected] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return null;
  }

  const today = localDateString();
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const best = data.reduce((b, d, i) => (d.count > (data[b]?.count ?? 0) ? i : b), 0);
  const days = data.map((d) => {
    const weekday = new Date(d.date).getUTCDay(); // "YYYY-MM-DD" parses as UTC midnight
    const isToday = d.date === today;
    return {
      short: isToday ? 'today' : DAYS[weekday] ?? '',
      long: isToday ? 'today' : DAY_NAMES[weekday] ?? '',
      count: d.count,
      isToday,
    };
  });
  const labelled = selected ?? (data[best]!.count > 0 ? best : null);

  return (
    <div onPointerLeave={() => setSelected(null)}>
      <div
        role="group"
        aria-label="verses read each day"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
          height: PLOT_HEIGHT + LABEL_ROOM,
          borderBottom: '1px solid var(--color-outline)',
        }}
      >
        {days.map((d, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${d.long}: ${numberFormat.format(d.count)} ${d.count === 1 ? 'verse' : 'verses'}`}
            onClick={() => setSelected(i)}
            onFocus={() => setSelected(i)}
            onBlur={() => setSelected(null)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSelected(i); }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 'var(--space-1)',
              height: '100%',
              padding: 0,
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                fontFamily: 'var(--font-headline)',
                fontSize: '0.8125rem',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--color-text-primary)',
                visibility: labelled === i ? 'visible' : 'hidden',
              }}
            >
              {numberFormat.format(d.count)}
            </span>
            <span
              aria-hidden="true"
              style={{
                width: 'min(24px, 60%)',
                height: Math.round((d.count / maxCount) * PLOT_HEIGHT),
                borderRadius: '4px 4px 0 0',
                backgroundColor: 'var(--color-primary)',
                // only a tapped / hovered day stands out; at rest every bar is full strength
                opacity: selected === null || selected === i ? 1 : 0.55,
                transition: 'opacity var(--duration-fast) var(--easing-standard)',
              }}
            />
          </button>
        ))}
      </div>
      <div
        aria-hidden="true"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
          marginTop: 'var(--space-2)',
          fontFamily: 'var(--font-body)',
          fontSize: '0.75rem',
          textAlign: 'center',
        }}
      >
        {days.map((d, i) => (
          <span
            key={i}
            style={{
              color: d.isToday ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
              fontWeight: d.isToday ? 700 : 400,
            }}
          >
            {d.short}
          </span>
        ))}
      </div>
    </div>
  );
}
