'use client';
/**
 * LoginPageClient.tsx — 2-step OTP sign-in flow.
 *
 * Step 1: email → POST /api/auth/otp/send
 * Step 2: 6–10 digit code → POST /api/auth/otp/verify ("send a new code" resends)
 *         → supabase.auth.setSession (triggers useAuth onAuthStateChange)
 *         → if localStorage guest token: POST /api/auth/migrate → clear token
 *         → navigate to /read
 *
 * Language rules (R4): no "wrong code", no "expired", no urgency.
 * Error message: "that code didn't work — request a new one"
 */
import { useState, useRef } from 'react';
import Link from 'next/link';
import { sendOtp, verifyOtp, migrateGuest } from '../../../lib/api';
import type { AuthContext } from '../../../lib/api';
import { getBrowserSupabaseClient } from '../../../lib/supabase';
import { logger } from '../../../lib/logger';
import { getGuestToken, clearGuestToken } from '../../../lib/authStorage';

type Step = 'email' | 'code';

// Shown when the browser blocks site storage: a session can't be kept, so
// sign-in can't work (reading as a guest still does).
// Supabase Auth sends 6-digit codes by default; the length is a project
// setting (up to 10), so accept any of them.
const MIN_CODE_LENGTH = 6;
const MAX_CODE_LENGTH = 10;

const STORAGE_BLOCKED =
  "sign-in needs this site's storage — allow cookies for lectio, then try again";

export function LoginPageClient() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  // ── Step 1: send OTP (also "send a new code" on step 2) ───────────────────
  async function sendCode(isResend: boolean) {
    setError(null);
    setNotice(null);
    if (!getBrowserSupabaseClient()) {
      setError(STORAGE_BLOCKED);
      return;
    }
    setIsLoading(true);
    logger.action(isResend ? 'otp:resend' : 'otp:send');
    try {
      await sendOtp(email.trim());
      setStep('code');
      setCode('');
      if (isResend) setNotice('a new code is on its way');
      logger.action('otp:send:success');
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err) {
      logger.error('otp:send:failed', err);
      setError(
        isResend
          ? "couldn't send a new code just now — wait a minute and try again"
          : "couldn't send a code to that address — check the email and try again",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    void sendCode(false);
  }

  // ── Step 2: verify OTP + migrate guest ────────────────────────────────────
  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    // Checked before verifying so the code isn't used up for nothing.
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setError(STORAGE_BLOCKED);
      return;
    }
    setIsLoading(true);
    logger.action('otp:verify');
    try {
      const result = await verifyOtp(email.trim(), code.trim());

      // Set the Supabase session on the client so useAuth picks it up via onAuthStateChange
      await supabase.auth.setSession({
        access_token: result.accessToken,
        refresh_token: result.refreshToken,
      });

      // Migrate guest progress if a guest token exists
      const guestToken = getGuestToken();
      if (guestToken) {
        const bearerAuth: AuthContext = { type: 'bearer', token: result.accessToken };
        try {
          const migrationResult = await migrateGuest(guestToken, bearerAuth);
          logger.action('guest:migrate:success', migrationResult);
          // Only forget the guest once its reads are safely on the account.
          clearGuestToken();
        } catch (err) {
          // Keep the guest token: the reads still live on the guest account,
          // and the migration is retried automatically on the next sign-in
          // (see useAuth → retryPendingMigration).
          logger.error('guest:migrate:failed', err);
        }
      }

      logger.action('otp:verify:success');
      // Full reload on purpose: drops the guest's cached queries.
      window.location.href = '/read';
    } catch (err) {
      logger.error('otp:verify:failed', err);
      setError("that code didn't work — request a new one");
    } finally {
      setIsLoading(false);
    }
  }

  // ── Shared styles ─────────────────────────────────────────────────────────
  const linkBtnStyle: React.CSSProperties = {
    fontFamily: 'var(--font-headline)',
    fontSize: '0.875rem',
    color: 'var(--color-text-muted)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    textTransform: 'lowercase',
    padding: 0,
    textAlign: 'left',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: 'var(--space-3) var(--space-4)',
    fontFamily: 'var(--font-body)',
    fontSize: '1rem',
    color: 'var(--color-text-primary)',
    backgroundColor: 'var(--color-bg-surface)',
    border: '1px solid var(--color-outline)',
    borderRadius: 'var(--radius-md)',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const primaryBtnStyle: React.CSSProperties = {
    width: '100%',
    padding: 'var(--space-3) var(--space-4)',
    fontFamily: 'var(--font-headline)',
    fontSize: '1rem',
    fontWeight: 500,
    color: 'var(--color-bg-page)',
    backgroundColor: 'var(--color-primary)',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    cursor: isLoading ? 'wait' : 'pointer',
    textTransform: 'lowercase' as const,
    opacity: isLoading ? 0.7 : 1,
  };

  return (
    <div
      style={{
        maxWidth: '24rem',
        margin: '0 auto',
        padding: 'var(--space-12) var(--space-6)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-8)',
      }}
    >
      {/* Header */}
      <div>
        <h1
          style={{
            fontFamily: 'var(--font-headline)',
            fontSize: '1.5rem',
            fontWeight: 600,
            color: 'var(--color-text-primary)',
            textTransform: 'lowercase',
            margin: '0 0 var(--space-2)',
          }}
        >
          {step === 'email' ? 'sign in' : 'enter your code'}
        </h1>
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: '0.9375rem',
            color: 'var(--color-text-muted)',
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {step === 'email'
            ? "we'll send a sign-in code to your email"
            : 'we sent a sign-in code to ' + email}
        </p>
      </div>

      {/* Step 1: email form */}
      {step === 'email' && (
        <form
          onSubmit={handleSendCode}
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <input
            ref={emailRef}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            autoFocus
            autoComplete="email"
            style={inputStyle}
          />
          <button type="submit" disabled={isLoading || !email.trim()} style={primaryBtnStyle}>
            {isLoading ? 'sending\u2026' : 'send code'}
          </button>
          {error && (
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-text-muted)', margin: 0 }}>
              {error}
            </p>
          )}
        </form>
      )}

      {/* Step 2: OTP form */}
      {step === 'code' && (
        <form
          onSubmit={(e) => { void handleVerify(e); }}
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <input
            ref={codeRef}
            type="text"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, MAX_CODE_LENGTH))}
            placeholder="code from your email"
            aria-label="sign-in code"
            required
            autoComplete="one-time-code"
            style={{ ...inputStyle, letterSpacing: '0.25em', textAlign: 'center', fontSize: '1.25rem' }}
          />
          <button
            type="submit"
            disabled={isLoading || code.trim().length < MIN_CODE_LENGTH}
            style={primaryBtnStyle}
          >
            {isLoading ? 'verifying\u2026' : 'verify'}
          </button>
          {(error ?? notice) && (
            <p
              role="status"
              style={{ fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-text-muted)', margin: 0 }}
            >
              {error ?? notice}
            </p>
          )}
          <button
            type="button"
            onClick={() => { void sendCode(true); }}
            disabled={isLoading}
            style={linkBtnStyle}
          >
            send a new code
          </button>
          <button
            type="button"
            onClick={() => { setStep('email'); setCode(''); setError(null); setNotice(null); }}
            style={linkBtnStyle}
          >
            use a different email
          </button>
        </form>
      )}

      {/* Back to reading link */}
      <Link
        href="/read"
        style={{
          fontFamily: 'var(--font-headline)',
          fontSize: '0.875rem',
          color: 'var(--color-text-muted)',
          textDecoration: 'none',
          textTransform: 'lowercase',
        }}
      >
        continue without signing in
      </Link>
    </div>
  );
}
