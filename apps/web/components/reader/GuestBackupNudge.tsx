'use client';
/**
 * GuestBackupNudge.tsx
 *
 * One-per-session inline banner shown to guest users after ≥ 10 chapters are
 * marked read in the current session.
 *
 * Rules (R3, R4):
 *   - No pressure language ("you might lose your progress" not "you WILL lose it")
 *   - Entirely dismissible — once dismissed it does not reappear this session
 *   - sessionStorage key ensures it shows at most once per browser session
 *
 * Actions use the shared Button: sign in (primary), not now (text).
 */
import { Button } from '../ui/Button';

const SESSION_KEY = 'lectio_nudge_shown';

interface GuestBackupNudgeProps {
  onDismiss: () => void;
  onSignIn: () => void;
}

/** Remembers (for this browser session) that the nudge was shown. */
function rememberShown(): void {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // storage blocked — the nudge may show again next session; harmless
  }
}

export function GuestBackupNudge({ onDismiss, onSignIn }: GuestBackupNudgeProps) {
  function handleDismiss() {
    rememberShown();
    onDismiss();
  }

  function handleSignIn() {
    rememberShown();
    onSignIn();
  }

  return (
    <div
      role="status"
      aria-label="sign in to keep your progress"
      style={{
        padding: 'var(--space-4) var(--space-5)',
        borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--color-bg-surface)',
        border: '1px solid var(--color-outline)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
      }}
    >
      <p
        style={{
          margin: 0,
          fontFamily: 'var(--font-body)',
          fontSize: '0.875rem',
          color: 'var(--color-text-primary)',
          lineHeight: 1.5,
        }}
      >
        your reading is saved on this device — sign in to keep it across devices
      </p>

      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant="primary" size="sm" onClick={handleSignIn}>
          sign in
        </Button>
        <Button variant="text" size="sm" onClick={handleDismiss}>
          not now
        </Button>
      </div>
    </div>
  );
}

/** Returns true if the nudge should be shown this session (not already dismissed). */
export function shouldShowNudge(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === null;
  } catch {
    return false; // can't remember a dismissal, so don't nag
  }
}
