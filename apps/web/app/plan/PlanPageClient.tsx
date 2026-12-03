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
 *   4. Groups the days into weeks of the plan (days 1–7 = week 1)
 *   5. Scrolls to today's row on first render via a ref; "today" in the
 *      header scrolls back to it
 *   6. Tapping any row → client-side navigation to /read?day=N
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
import { Button } from '../../components/ui/Button';

const DAYS_PER_WEEK = 7;

interface Week {
  number: number;
  days: PlanDaySummary[];
}

function groupByWeek(days: PlanDaySummary[]): Week[] {
  const weeks: Week[] = [];
  for (const day of days) {
    const number = Math.ceil(day.dayNumber / DAYS_PER_WEEK);
    const last = weeks[weeks.length - 1];
    if (last && last.number === number) last.days.push(day);
    else weeks.push({ number, days: [day] });
  }
  return weeks;
}

/** "5 of 7 read", or nothing for a week not started yet */
function weekProgress(week: Week): string | null {
  const read = week.days.filter((d) => d.completionPct >= 100).length;
  const touched = week.days.some((d) => d.completionPct > 0 || d.offsetFromToday <= 0);
  return touched ? `${read} of ${week.days.length} read` : null;
}

const weekHeadingStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: 'var(--space-3)',
  padding: '0 var(--space-3)',
  margin: '0 0 var(--space-1)',
  fontFamily: 'var(--font-headline)',
  fontSize: '0.9375rem',
  fontWeight: 700,
  color: 'var(--color-text-primary)',
};

export function PlanPageClient() {
  const { auth, userKey } = useAuthContext();
  const todayRowRef = useRef<HTMLLIElement | null>(null);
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

  function scrollToToday() {
    const row = todayRowRef.current;
    if (!row) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    row.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    row.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }

  const hasToday = !!days?.some((d) => d.isToday);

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
        action={
          hasToday ? (
            <Button variant="ghost" size="sm" onClick={scrollToToday}>
              today
            </Button>
          ) : undefined
        }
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

      {/* The plan, a week at a time */}
      {!isLoading && days && days.length > 0 && (
        <div style={{ margin: '0 calc(-1 * var(--space-3))', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {groupByWeek(days).map((week) => {
            const progress = weekProgress(week);
            const first = week.days[0]!.dayNumber;
            const last = week.days[week.days.length - 1]!.dayNumber;
            return (
              <section key={week.number} aria-labelledby={`week-${week.number}`}>
                <h2 id={`week-${week.number}`} style={weekHeadingStyle}>
                  <span>week {week.number}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '0.8125rem', fontWeight: 400, color: 'var(--color-text-secondary)' }}>
                    {progress ? `${progress} · ` : ''}days {first}–{last}
                  </span>
                </h2>
                <ol role="list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {week.days.map((day) => (
                    <li key={day.dayNumber} ref={day.isToday ? todayRowRef : null}>
                      <PlanDayRow
                        dayNumber={day.dayNumber}
                        label={day.label}
                        completionPct={day.completionPct}
                        isToday={day.isToday}
                        offsetFromToday={day.offsetFromToday}
                        href={day.isToday ? '/read' : `/read?day=${day.dayNumber}`}
                      />
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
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
