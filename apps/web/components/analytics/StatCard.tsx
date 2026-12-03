'use client';

import * as React from 'react';
import { Text } from '../ui/Text';

interface StatCardProps {
  label: string;
  value: string | number;
}

export function StatCard({ label, value }: StatCardProps) {
  return (
    <div
      style={{
        backgroundColor: 'var(--color-stat-card-bg)',
        padding: 'var(--space-4) var(--space-3)',
        minWidth: 0,
        // the value below is sized from this card's width (cqi units)
        containerType: 'inline-size',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        border: 'none',
        borderRadius: 'var(--radius-lg)'
      }}
    >
      <div 
        style={{ 
          fontSize: '10px', 
          letterSpacing: '0.18em', 
          color: 'var(--color-text-muted)', 
          textTransform: 'uppercase' 
        }}
      >
        {label}
      </div>
      <Text 
        variant="display" 
        style={{ 
          fontFamily: 'var(--font-headline)', 
          // sized from the card's width, so even "31102" fits on a 320px phone
          fontSize: 'min(2.5rem, 30cqi)',
          fontWeight: 300,
          marginTop: 'var(--space-2)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Text>
    </div>
  );
}
