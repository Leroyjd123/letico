'use client';
/**
 * JourneyPageClient.tsx — Analytics screen data shell.
 *
 * Data flow:
 *   1. useAuthContext() → AuthContext
 *   2. GET /api/progress/summary → ProgressSummary (completionPct, streakDays, aheadBehindDays)
 *   3. GET /api/progress/daily-counts?days=7 → DailyCount[]
 *
 * Renders: the summary panel (StatusCard: where you stand against the plan,
 * as a sentence, with three StatCard figures under it), then the last 7 days.
 * No gamification language anywhere. R1-compliant.
 */
import { useQuery } from '@tanstack/react-query';
import { useAuthContext } from '../../components/providers/AuthProvider';
import { queryKeys } from '../../lib/queryKeys';
import { getProgressSummary, getDailyCounts } from '../../lib/api';
import { StatusCard } from '../../components/analytics/StatusCard';
import { StatCard } from '../../components/analytics/StatCard';
import { ProgressGraph } from '../../components/analytics/ProgressGraph';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { RetryButton } from '../../components/ui/RetryButton';
import type { DailyCount } from '@lectio/types';

const numberFormat = new Intl.NumberFormat();

/** "325 verses on 5 of the last 7 days" */
function weekSummary(days: DailyCount[]): string {
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  return `${numberFormat.format(total)} ${total === 1 ? 'verse' : 'verses'} on ${active} of the last ${days.length} days`;
}

const sectionHeadingStyle: React.CSSProperties = {
  fontFamily: 'var(--font-headline)',
  fontSize: '1.125rem',
  fontWeight: 700,
  letterSpacing: '-0.01em',
  color: 'var(--color-text-primary)',
  margin: 0,
};

const sectionNoteStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.875rem',
  color: 'var(--color-text-secondary)',
  margin: 'var(--space-1) 0 var(--space-5)',
};

export function JourneyPageClient() {
  const { auth, userKey } = useAuthContext();

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    isFetching: summaryFetching,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: queryKeys.summary(userKey),
    queryFn: () => getProgressSummary(auth!),
    enabled: auth !== null,
    staleTime: 60_000,
  });

  const { data: dailyCounts, isLoading: dailyLoading } = useQuery({
    queryKey: queryKeys.dailyCounts(userKey, 7),
    queryFn: () => getDailyCounts(7, auth!),
    enabled: auth !== null,
    staleTime: 60_000,
  });

  // Auth not yet provisioned — same loading state as every other screen
  if (auth === null) return <EmptyState title="loading…" />;

  const isError = summaryError && !summary;
  const isLoading = !isError && (summaryLoading || !summary);
  const hasReads = summary && summary.totalVersesRead > 0;
  const hasRecentActivity = dailyCounts && dailyCounts.some((d) => d.count > 0);

  return (
    <div className="page">
      <PageHeader title="your journey" subtitle="mapping the quiet evolution of your reading" />

      {/* Loading skeleton — the same two blocks the screen settles into */}
      {isLoading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }} aria-hidden="true">
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
          {[196, 200].map((height, i) => (
            <div
              key={i}
              style={{
                height,
                borderRadius: 'var(--radius-xl)',
                backgroundColor: 'var(--color-bg-surface)',
                animation: 'pulse 1.4s ease-in-out infinite',
                animationDelay: `${i * 120}ms`,
              }}
            />
          ))}
        </div>
      )}

      {isError && (
        <EmptyState
          title="your journey couldn't load"
          description="check your connection and try again"
          action={<RetryButton onRetry={() => void refetchSummary()} isRetrying={summaryFetching} />}
        />
      )}

      {/* Journey content */}
      {!isLoading && summary && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
          <StatusCard aheadBehindDays={summary.aheadBehindDays} completionPct={summary.completionPct}>
            <StatCard label="of your plan" value={`${Math.round(summary.completionPct)}%`} />
            <StatCard label={summary.streakDays === 1 ? 'day in a row' : 'days in a row'} value={summary.streakDays} />
            <StatCard label="verses read" value={summary.totalVersesRead} />
          </StatusCard>

          {/* Last 7 days — only shown when there is recent activity */}
          {!dailyLoading && dailyCounts && hasRecentActivity && (
            <section aria-labelledby="journey-week">
              <h2 id="journey-week" style={sectionHeadingStyle}>
                last 7 days
              </h2>
              <p style={sectionNoteStyle}>{weekSummary(dailyCounts)}</p>
              <ProgressGraph data={dailyCounts} />
            </section>
          )}

          {/* Empty state — no reads recorded yet */}
          {!hasReads && <EmptyState title="your reading history will appear here" />}
        </div>
      )}
    </div>
  );
}
