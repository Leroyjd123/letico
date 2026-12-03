'use client';

import * as React from 'react';
import { Text } from '../ui/Text';

interface StatusCardProps {
  /** Whole plan days ahead (+) or behind (−); 0 = on track; null = no plan date. */
  aheadBehindDays: number | null;
}

// Rules: never "you're behind" on its own, never "you missed".
function statusFor(days: number): string {
  if (days === 0) return "you're right on track with your reading intention";
  const n = Math.abs(days);
  const unit = n === 1 ? 'day' : 'days';
  return days > 0
    ? `currently ${n} ${unit} ahead of your reading intention`
    : `currently ${n} ${unit} behind your reading intention`;
}

export function StatusCard({ aheadBehindDays }: StatusCardProps) {
  if (aheadBehindDays === null) {
    return null;
  }

  const statusText = statusFor(aheadBehindDays);

  return (
    <div
      style={{
        backgroundColor: 'var(--color-stat-card-bg)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-4)',
        marginTop: 'var(--space-4)',
      }}
      aria-label={statusText}
    >
      <Text variant="subheading" color="primary">
        {statusText}
      </Text>
    </div>
  );
}
