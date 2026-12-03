'use client';
import { Button } from './Button';

interface RetryButtonProps {
  onRetry: () => void;
  isRetrying?: boolean;
  label?: string;
}

export function RetryButton({
  onRetry,
  isRetrying = false,
  label = 'try again',
}: RetryButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onRetry}
      disabled={isRetrying}
      aria-label={isRetrying ? 'retrying…' : label}
      style={{ cursor: isRetrying ? 'wait' : undefined }}
    >
      {isRetrying ? 'retrying…' : label}
    </Button>
  );
}
