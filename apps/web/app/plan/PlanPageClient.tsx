'use client';
/**
 * PlanPageClient.tsx
 *
 * Renders every day of the reader's plan.
 *
 * Data flow:
 *   1. useAuthContext() → AuthContext
 *   2. GET /api/auth/me → { planId } — the user's active reading plan
 *   3. GET /api/plan/:planId/days/summary → Array<DaySummary> (completion for all 365 days)
 *   4. Scrolls to today's row on first render via a ref
 *   5. Tapping any row → client-side navigation to /read?day=N
 *
 * No locked days, no disabled states. R2: all days freely navigable.
 */
import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { MeResult, PlanDaySummary, PlanListItem } from '@lectio/types';
import { useAuthContext } from '../../components/providers/AuthProvider';
import { getMe, getPlanDaysSummary, listPlans } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { PlanDayRow } from '../../components/plan/PlanDayRow';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/layout/PageHeader';
import { RetryButton } from '../../components/ui/RetryButton';

export function PlanPageClient() {
  const { auth, userKey } = useAuthContext();
  const todayRowRef = useRef<HTMLDivElement | null>(null);
  const didScroll = useRef(false);

  // ── Resolve user's planId ─────────────────────────────────────────────────
  const {
    data: me,
    isError: meError,
    isFetching: meFetching,
    refetch: refetchMe,
  } = useQuery<MeResult>({
    queryKey: queryKeys.me(userKey),
    queryFn: () => getMe(auth!),
    enabled: auth !== null,
    staleTime: 5 * 60_000,
  });

  const { data: plans } = useQuery<PlanListItem[]>({
    queryKey: queryKeys.plans(),
    queryFn: listPlans,
    staleTime: 60 * 60_000,
  });
  const plan = plans?.find((p) => p.id === me?.planId);

  // ── Every day's completion in one call ────────────────────────────────────
  const {
    data: days,
    isLoading: daysLoading,
    isError: daysError,
    isFetching: daysFetching,
    refetch: refetchDays,
  } = useQuery<PlanDaySummary[]>({
    queryKey: queryKeys.planSummary(userKey, me?.planId ?? ''),
    queryFn: () => getPlanDaysSummary(me!.planId!, auth!),
    enabled: auth !== null && !!me?.planId,
    staleTime: 2 * 60_000,
  });

  // ── Scroll today into view once (not on every background refetch) ────────
  useEffect(() => {
    if (didScroll.current || !todayRowRef.current) return;
    didScroll.current = true;
    todayRowRef.current.scrollIntoView({ block: 'center' });
  }, [days]);

  // ── Auth loading ──────────────────────────────────────────────────────────
  if (auth === null) return <EmptyState title="loading…" />;

  // Either request failing (profile or days) gets the same retry, never an
  // endless skeleton.
  const isError = (meError && !me) || (daysError && !days);
  const isLoading = !isError && (daysLoading || !me);

  return (
    <div className="page">
      <PageHeader
        title="reading plan"
        subtitle={plan ? `${plan.name} · ${plan.totalDays} days` : '\u00a0'}
        sticky
      />

      {/* Loading skeletons */}
      {isLoading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              style={{
                height: 52,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-bg-surface)',
                animation: 'pulse 1.4s ease-in-out infinite',
                animationDelay: `${i * 60}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* 365-day list */}
      {!isLoading && days && days.length > 0 && (
        <div style={{ margin: '0 calc(-1 * var(--space-3))' }}>
          {days.map((day) => (
            <div key={day.dayNumber} ref={day.isToday ? todayRowRef : null}>
              <PlanDayRow
                dayNumber={day.dayNumber}
                label={day.label}
                completionPct={day.completionPct}
                isToday={day.isToday}
                offsetFromToday={day.offsetFromToday}
                href={day.isToday ? '/read' : `/read?day=${day.dayNumber}`}
              />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {isError && (
        <EmptyState
          title="your plan couldn't load"
          description="check your connection and try again"
          action={
            <RetryButton
              onRetry={() => void (meError && !me ? refetchMe() : refetchDays())}
              isRetrying={meFetching || daysFetching}
            />
          }
        />
      )}

      {/* Empty state */}
      {!isLoading && !isError && (!days || days.length === 0) && (
        <EmptyState title="your plan will appear here once you start reading" />
      )}
    </div>
  );
}
