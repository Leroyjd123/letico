'use client';

/**
 * useAuth.ts — single source of auth state for the frontend.
 *
 * Resolution order on mount:
 *   1. Supabase session (signed-in user)  → { type: 'bearer', token }
 *   2. stored guest token                → { type: 'guest', guestToken }
 *   3. Neither found                     → auto-provision via POST /auth/guest
 *
 * If provisioning fails (API down / offline) the caller gets
 * provisionFailed = true and can retry, instead of an endless "loading…".
 *
 * If the session ends while the app is open (signed out here or on another
 * device, refresh token revoked) and there is no guest to fall back to, a
 * fresh guest is provisioned — the app never sits on "loading…".
 *
 * Signed in but a guest token is still stored → a previous guest migration
 * failed; it is retried here (the token is only cleared once it succeeds).
 *
 * If the browser blocks site storage the Supabase client can't be created;
 * the app then runs as a guest (sign-in unavailable) instead of crashing.
 *
 * A guest the API no longer knows (401 — archived after long inactivity) can
 * never work again, so a fresh guest is started instead of failing forever.
 */
import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthContext } from '../lib/api';
import { ApiError, createGuest, migrateGuest } from '../lib/api';
import { getBrowserSupabaseClient } from '../lib/supabase';
import { getGuestToken, setGuestToken, clearGuestToken } from '../lib/authStorage';
import { logger } from '../lib/logger';

export interface AuthState {
  auth: AuthContext | null;
  isProvisioning: boolean;
  provisionFailed: boolean;
  retryProvision: () => void;
}

function fromGuest(): AuthContext | null {
  const token = getGuestToken();
  return token ? { type: 'guest', guestToken: token } : null;
}

export function useAuth(): AuthState {
  const [auth, setAuth] = useState<AuthContext | null>(null);
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [provisionFailed, setProvisionFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const queryClient = useQueryClient();
  const retryProvision = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    let cancelled = false;

    async function retryPendingMigration(accessToken: string) {
      const guestToken = getGuestToken();
      if (!guestToken) return;
      try {
        const result = await migrateGuest(guestToken, { type: 'bearer', token: accessToken });
        clearGuestToken();
        logger.action('guest:migrate:retried', result);
        void queryClient.invalidateQueries({ queryKey: ['plan'] });
        void queryClient.invalidateQueries({ queryKey: ['progress'] });
      } catch (err) {
        logger.error('guest:migrate:retry-failed', err);
      }
    }

    async function initialize() {
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      if (cancelled) return;
      if (session) {
        setAuth({ type: 'bearer', token: session.access_token });
        void retryPendingMigration(session.access_token);
        return;
      }

      const guest = fromGuest();
      if (guest) {
        setAuth(guest);
        return;
      }

      setAuth(null);
      setIsProvisioning(true);
      setProvisionFailed(false);
      try {
        const created = await createGuest();
        if (cancelled) return;
        setGuestToken(created.guestToken);
        setAuth({ type: 'guest', guestToken: created.guestToken });
      } catch {
        if (!cancelled) setProvisionFailed(true);
      } finally {
        if (!cancelled) setIsProvisioning(false);
      }
    }

    void initialize();

    const subscription = supabase?.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (session) {
        // Only replace state when the token actually changed.
        setAuth((prev) =>
          prev?.type === 'bearer' && prev.token === session.access_token
            ? prev
            : { type: 'bearer', token: session.access_token },
        );
        return;
      }
      if (event !== 'SIGNED_OUT') return; // INITIAL_SESSION etc.: initialize() handles it
      const guest = fromGuest();
      if (guest) {
        setAuth(guest);
      } else {
        // No session and no guest: start over with a fresh guest.
        setAuth(null);
        setAttempt((n) => n + 1);
      }
    }).data.subscription;

    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, [attempt, queryClient]);

  useEffect(() => {
    if (auth?.type !== 'guest') return;
    const token = auth.guestToken;
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'error') return;
      const err = event.action.error;
      if (!(err instanceof ApiError) || err.status !== 401 || getGuestToken() !== token) return;
      logger.action('guest:unknown:reprovision');
      clearGuestToken();
      setAuth(null);
      setAttempt((n) => n + 1);
    });
  }, [auth, queryClient]);

  return { auth, isProvisioning, provisionFailed, retryProvision };
}
