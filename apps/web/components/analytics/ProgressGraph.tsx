'use client';

import * as React from 'react';
import type { DailyCount } from '@lectio/types';

interface ProgressGraphProps {
  data: DailyCount[];
}

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const PLOT_HEIGHT = 96; // px — fixed, so the graph doesn't grow with the screen width
const DOT_SIZE = 6; // px

/**
 * Verses read per day, as a quiet line.
 *
 * Only the line is SVG (stretched to fill, with a non-scaling stroke); the dots
 * and day labels are plain HTML, so their size never depends on the width.
 */
export function ProgressGraph({ data }: ProgressGraphProps) {
  if (!data || data.length === 0) {
    return null;
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const points = data.map((d, i) => ({
    // percentages of the plot area (the wrapper's padding keeps edge dots in view)
    x: data.length < 2 ? 50 : (i / (data.length - 1)) * 100,
    y: 100 - (d.count / maxCount) * 100,
    day: DAYS[new Date(d.date).getUTCDay()] ?? '',
    count: d.count,
  }));
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
  const summary = points.map((p) => `${p.day} ${p.count}`).join(', ');

  return (
    <div
      role="img"
      aria-label={`verses read each day: ${summary}`}
      style={{ marginTop: 'var(--space-6)', width: '100%', padding: `0 ${DOT_SIZE / 2}px` }}
    >
      <div style={{ position: 'relative', height: PLOT_HEIGHT, margin: `${DOT_SIZE / 2}px 0` }}>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}
        >
          <path
            d={pathD}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            opacity={0.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        {points.map((p, i) => (
          <span
            key={i}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: DOT_SIZE,
              height: DOT_SIZE,
              marginLeft: -DOT_SIZE / 2,
              marginTop: -DOT_SIZE / 2,
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary)',
            }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          height: '1rem',
          marginTop: 'var(--space-2)',
          fontFamily: 'var(--font-body)',
          fontSize: '0.75rem',
          color: 'var(--color-text-muted)',
        }}
      >
        {points.map((p, i) => (
          <span
            key={i}
            style={{ position: 'absolute', left: `${p.x}%`, transform: 'translateX(-50%)' }}
          >
            {p.day}
          </span>
        ))}
      </div>
    </div>
  );
}
