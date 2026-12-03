'use client';
/**
 * SettingsPageClient.tsx
 *
 * Sections:
 *   account    — who is signed in (their email), sign in / sign out
 *   reading    — the plan (a picker only when there's more than one), start date
 *   appearance — theme (match device / light / dark / sepia)
 *   your data  — download every read, start over (says what it clears; asks first)
 *
 * Design rules:
 *   - CSS tokens only, no hardcoded hex
 *   - All visible text lowercase
 *   - No gamification language
 *   - Actions use the shared Button, so they look like actions, not disabled text
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthContext } from '../../components/providers/AuthProvider';
import { getBrowserSupabaseClient } from '../../lib/supabase';
import {
  listPlans,
  getMe,
  updateUser,
  resetProgress,
  exportProgress,
} from '../../lib/api';
import { useTheme } from '../../hooks/useTheme';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { isPlausibleStartDate } from '../../lib/dates';
import { queryKeys } from '../../lib/queryKeys';
import { clearGuestToken } from '../../lib/authStorage';
import { logger } from '../../lib/logger';
import type { Theme } from '../../hooks/useTheme';

// ── Shared styles ─────────────────────────────────────────────────────────────

const sectionStyle: React.CSSProperties = {
  marginTop: 'var(--space-8)',
};

const sectionHeadingStyle: React.CSSProperties = {
  fontFamily: 'var(--font-headline)',
  fontSize: '1.125rem',
  fontWeight: 700,
  letterSpacing: '-0.01em',
  color: 'var(--color-text-primary)',
  margin: '0 0 var(--space-1)',
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 'var(--space-4)',
  minHeight: '3.5rem',
  padding: 'var(--space-3) 0',
  borderBottom: '1px solid var(--color-outline)',
};

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.9375rem',
  fontWeight: 500,
  color: 'var(--color-text-primary)',
  margin: 0,
};

const descriptionStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.8125rem',
  lineHeight: 1.4,
  color: 'var(--color-text-secondary)',
  margin: '0.125rem 0 0',
};

const noteStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.8125rem',
  color: 'var(--color-text-secondary)',
  margin: 0,
  padding: 'var(--space-2) 0',
};

/** A label (with an optional line under it) on the left, an action on the right. */
function Row({
  label,
  description,
  htmlFor,
  children,
}: {
  label: string;
  description?: string | undefined;
  htmlFor?: string;
  children?: React.ReactNode;
}) {
  return (
    <div style={rowStyle}>
      <div style={{ minWidth: 0 }}>
        {htmlFor ? (
          <label htmlFor={htmlFor} style={{ ...labelStyle, display: 'block' }}>
            {label}
          </label>
        ) : (
          <p style={labelStyle}>{label}</p>
        )}
        {description && <p style={descriptionStyle}>{description}</p>}
      </div>
      {children && <div style={{ flexShrink: 0 }}>{children}</div>}
    </div>
  );
}

const numberFormat = new Intl.NumberFormat();

/** Text buttons carry side padding for their tap area; this lines their words up with the row's edge. */
const flushRight: React.CSSProperties = { marginRight: 'calc(-1 * var(--space-4))' };

const DATE_SAVE_DELAY_MS = 700;

// ── Component ─────────────────────────────────────────────────────────────────

export function SettingsPageClient() {
  const { auth, userKey, isProvisioning } = useAuthContext();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  // ── Signed-in email (from the session; the API doesn't return it) ────────
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    if (auth?.type !== 'bearer') {
      setEmail(null);
      return;
    }
    let live = true;
    void getBrowserSupabaseClient()
      ?.auth.getSession()
      .then(({ data }) => {
        if (live) setEmail(data.session?.user.email ?? null);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [auth]);

  // ── Sign out ──────────────────────────────────────────────────────────────
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    setSignOutError(false);
    try {
      // signOut reports failures (e.g. offline) in its result rather than
      // throwing; the session is still active then, so don't pretend otherwise.
      const supabase = getBrowserSupabaseClient();
      const { error } = supabase ? await supabase.auth.signOut() : { error: null };
      if (error) throw error;
      clearGuestToken();
      queryClient.clear();
      // Full reload on purpose: provisions a fresh guest with a clean slate.
      // Unsynced reads stay queued for this account (see belongsTo).
      window.location.href = '/read';
    } catch (err) {
      logger.error('auth:sign-out-failed', err);
      setSignOutError(true);
      setIsSigningOut(false);
    }
  }

  // ── Fetch user profile (planId, planStartDate) ────────────────────────────
  const { data: me } = useQuery({
    queryKey: queryKeys.me(userKey),
    queryFn: () => getMe(auth!),
    enabled: !!auth,
  });

  // ── Fetch available plans ─────────────────────────────────────────────────
  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: queryKeys.plans(),
    queryFn: () => listPlans(),
  });

  // ── Update user mutation (plan / start date) ──────────────────────────────
  const updateUserMutation = useMutation({
    mutationFn: (dto: { planId?: string; planStartDate?: string | null }) =>
      updateUser(dto, auth!),
    onSuccess: (result) => {
      // Show the saved values straight away, then refetch everything:
      // plan or start date changes what "today" is and every day's offset.
      queryClient.setQueryData<typeof me>(queryKeys.me(userKey), (prev) =>
        prev ? { ...prev, ...result } : prev,
      );
      void queryClient.invalidateQueries({ queryKey: ['me'] });
      void queryClient.invalidateQueries({ queryKey: ['plan'] });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
  });

  // ── Start date ────────────────────────────────────────────────────────────
  // Kept as a draft while typing and saved once it settles (or on leaving the
  // field). Typing a year one digit at a time would otherwise save 0002-…,
  // 0020-…, 0202-… on the way to 2026-…, refetching every screen each time.
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const dateTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(dateTimer.current), []);

  function saveStartDate(value: string) {
    clearTimeout(dateTimer.current);
    if (!isPlausibleStartDate(value)) return;
    if (!auth || value === me?.planStartDate) {
      setDateDraft(null);
      return;
    }
    updateUserMutation.mutate({ planStartDate: value }, { onSettled: () => setDateDraft(null) });
  }

  // ── Reset progress ────────────────────────────────────────────────────────
  const [resetConfirm, setResetConfirm] = useState(false);
  const [resetFlash, setResetFlash] = useState<string | null>(null);

  const resetMutation = useMutation({
    mutationFn: () => resetProgress(auth!),
    onSuccess: (result) => {
      setResetConfirm(false);
      setResetFlash(
        result.archivedCount === 0
          ? 'there was nothing to clear'
          : `cleared ${numberFormat.format(result.archivedCount)} ${result.archivedCount === 1 ? 'verse' : 'verses'}`,
      );
      setTimeout(() => setResetFlash(null), 4000);
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
      void queryClient.invalidateQueries({ queryKey: ['plan'] });
    },
    onError: () => {
      setResetConfirm(false);
      setResetFlash("reset didn't go through — nothing was changed");
      setTimeout(() => setResetFlash(null), 4000);
    },
  });

  // Asking first moves focus to "keep my reading", the safe choice.
  const resetConfirmRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (resetConfirm) resetConfirmRef.current?.querySelector('button')?.focus();
  }, [resetConfirm]);

  // ── Export data ───────────────────────────────────────────────────────────
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  async function handleExport() {
    if (!auth || isExporting) return;
    setIsExporting(true);
    setExportError(false);
    try {
      const data = await exportProgress(auth);
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lectio-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setExportError(true);
    } finally {
      setIsExporting(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const themes: Theme[] = ['auto', 'light', 'dark', 'sepia'];
  const themeLabel = (t: Theme) => (t === 'auto' ? 'match device' : t);
  const currentPlan = plans.find((p) => p.id === me?.planId) ?? (plans.length === 1 ? plans[0] : undefined);

  return (
    <div className="page">
      <PageHeader title="settings" />

      {/* ── Account ────────────────────────────────────────────────────────── */}
      <section aria-labelledby="settings-account">
        <h2 id="settings-account" style={sectionHeadingStyle}>account</h2>

        {isProvisioning && <Row label="loading…" />}

        {!isProvisioning && auth?.type === 'bearer' && (
          <>
            <Row label={email ? `signed in as ${email}` : 'signed in'} description="your reading is kept with your account">
              <Button
                variant="text"
                size="sm"
                onClick={() => { void handleSignOut(); }}
                disabled={isSigningOut}
                style={flushRight}
              >
                {isSigningOut ? 'signing out…' : 'sign out'}
              </Button>
            </Row>
            {signOutError && (
              <p role="status" style={noteStyle}>
                couldn&apos;t sign out — check your connection and try again
              </p>
            )}
          </>
        )}

        {!isProvisioning && auth?.type === 'guest' && (
          <Row label="reading as a guest" description="sign in to keep your reading on any device">
            <Link href="/login" className="lectio-btn lectio-btn--ghost" style={linkButtonStyle}>
              sign in
            </Link>
          </Row>
        )}
      </section>

      {/* ── Reading ─────────────────────────────────────────────────────────── */}
      <section aria-labelledby="settings-reading" style={sectionStyle}>
        <h2 id="settings-reading" style={sectionHeadingStyle}>reading</h2>

        {/* The plan: a picker only when there is a choice to make */}
        {plansLoading && <Row label="plan" description="loading…" />}
        {!plansLoading && plans.length <= 1 && (
          <Row
            label="plan"
            description={currentPlan ? `${currentPlan.name} · ${currentPlan.totalDays} days` : 'no plan yet'}
          />
        )}
        {!plansLoading && plans.length > 1 && (
          <div style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--color-outline)' }}>
            <p style={{ ...labelStyle, marginBottom: 'var(--space-3)' }}>plan</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {plans.map((plan) => {
                const isActive = me?.planId === plan.id;
                return (
                  <button
                    key={plan.id}
                    onClick={() => {
                      if (!auth || isActive) return;
                      updateUserMutation.mutate({ planId: plan.id });
                    }}
                    disabled={!auth || updateUserMutation.isPending}
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.9375rem',
                      color: isActive ? 'var(--color-primary)' : 'var(--color-text-primary)',
                      background: isActive ? 'var(--color-primary-fixed)' : 'none',
                      border: isActive ? '2px solid var(--color-primary)' : '1px solid var(--color-outline)',
                      borderRadius: 'var(--radius-lg)',
                      cursor: isActive ? 'default' : 'pointer',
                      padding: 'var(--space-3) var(--space-4)',
                      textAlign: 'left',
                      fontWeight: isActive ? 600 : 400,
                      opacity: updateUserMutation.isPending && !isActive ? 0.6 : 1,
                    }}
                    aria-pressed={isActive}
                  >
                    {plan.name}
                    <span
                      style={{
                        display: 'block',
                        fontSize: '0.8125rem',
                        color: 'var(--color-text-secondary)',
                        fontWeight: 400,
                        marginTop: 'var(--space-1)',
                      }}
                    >
                      {plan.totalDays} days
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Plan start date */}
        <Row label="start date" description="the date of day 1 — it sets which day is today" htmlFor="plan-start-date">
          <input
            id="plan-start-date"
            type="date"
            disabled={!auth}
            value={dateDraft ?? me?.planStartDate ?? ''}
            onChange={(e) => {
              const value = e.target.value;
              setDateDraft(value);
              clearTimeout(dateTimer.current);
              dateTimer.current = setTimeout(() => saveStartDate(value), DATE_SAVE_DELAY_MS);
            }}
            onBlur={() => {
              if (dateDraft === null) return;
              if (isPlausibleStartDate(dateDraft)) saveStartDate(dateDraft);
              else setDateDraft(null); // half-typed: put the saved date back
            }}
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.9375rem',
              color: 'var(--color-text-primary)',
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-outline)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-2) var(--space-3)',
              minHeight: '2.75rem',
              cursor: auth ? 'pointer' : 'not-allowed',
              opacity: auth ? 1 : 0.5,
            }}
          />
        </Row>
        {updateUserMutation.isError && (
          <p role="status" style={noteStyle}>
            that change didn&apos;t save — try again
          </p>
        )}
      </section>

      {/* ── Appearance ──────────────────────────────────────────────────────── */}
      <section aria-labelledby="settings-appearance" style={sectionStyle}>
        <h2 id="settings-appearance" style={sectionHeadingStyle}>appearance</h2>
        <div style={{ ...rowStyle, justifyContent: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-1)' }} role="group" aria-label="theme">
          {themes.map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              style={{
                fontFamily: 'var(--font-headline)',
                fontSize: '0.9375rem',
                fontWeight: 600,
                color: theme === t ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                background: theme === t ? 'var(--color-primary-fixed)' : 'transparent',
                border: 'none',
                borderRadius: 'var(--radius-full)',
                cursor: 'pointer',
                padding: 'var(--space-2) var(--space-4)',
                minHeight: '2.75rem',
              }}
              aria-pressed={theme === t}
            >
              {themeLabel(t)}
            </button>
          ))}
        </div>
      </section>

      {/* ── Your data ───────────────────────────────────────────────────────── */}
      {auth && (
        <section aria-labelledby="settings-data" style={sectionStyle}>
          <h2 id="settings-data" style={sectionHeadingStyle}>your data</h2>

          <Row label="download your reading" description="a file of every verse you've marked read, and when">
            <Button variant="text" size="sm" onClick={() => { void handleExport(); }} disabled={isExporting} style={flushRight}>
              {isExporting ? 'preparing…' : 'download'}
            </Button>
          </Row>
          {exportError && (
            <p role="status" style={noteStyle}>
              the download didn&apos;t work — check your connection and try again
            </p>
          )}

          <Row
            label="start over"
            description="clears every verse you've marked read, on every device. your plan and start date stay as they are."
          >
            {!resetConfirm && (
              <Button
                variant="text"
                size="sm"
                onClick={() => setResetConfirm(true)}
                style={{ ...flushRight, color: 'var(--color-error)' }}
              >
                clear reading
              </Button>
            )}
          </Row>
          {resetConfirm && (
            <div
              ref={resetConfirmRef}
              role="group"
              aria-labelledby="reset-question"
              style={{
                marginTop: 'var(--space-3)',
                padding: 'var(--space-4)',
                borderRadius: 'var(--radius-lg)',
                border: '1.5px solid var(--color-error)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-3)',
              }}
            >
              <p id="reset-question" style={{ ...labelStyle, fontWeight: 600 }}>
                clear all your reading? this can&apos;t be undone.
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <Button variant="ghost" size="sm" onClick={() => setResetConfirm(false)} disabled={resetMutation.isPending}>
                  keep my reading
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => resetMutation.mutate()}
                  disabled={resetMutation.isPending}
                  style={{ color: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                >
                  {resetMutation.isPending ? 'clearing…' : 'clear my reading'}
                </Button>
              </div>
            </div>
          )}
          {resetFlash && (
            <p role="status" style={noteStyle}>
              {resetFlash}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

const linkButtonStyle: React.CSSProperties = {
  color: 'var(--color-primary)',
  border: '1.5px solid var(--color-primary)',
  borderRadius: 'var(--radius-full)',
  padding: '0.5rem 1rem',
  fontSize: '0.875rem',
};
