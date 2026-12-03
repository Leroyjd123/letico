'use client';

/**
 * ReadPageClient.tsx — the reading screen for one plan day.
 *
 * Which day: `?day=N` (from the plan list or prev/next), otherwise today.
 *
 * Data flow:
 *   1. useAuthContext()            → auth + stable userKey (guest auto-provisioned)
 *   2. GET /auth/me                → planId + planStartDate
 *   3. GET /plan/today | /plan/:planId/day/:N
 *                                  → the day's exact chapters (across books),
 *                                    their verse ids and which are read
 *
 * Every chapter tile, the progress bar and "mark day complete" are derived
 * from that one plan-day response, which useVerseRead updates optimistically.
 * Because verse ids are part of the response, marking works offline.
 *
 * Architectural invariants:
 *   - All writes go through useVerseRead (→ sync queue → API); queued
 *     changes are re-applied to every fetch of the day (applyPending)
 *   - Never renders Bible text inline (R7)
 *   - No gamification, no pressure language (R3, R4)
 */
import { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { PlanDayChapter, PlanDayView, MeResult } from '@lectio/types';
import { ApiError, getPlanToday, getPlanDay, getMe, updateUser } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { isPlausibleStartDate, localDateString } from '../../lib/dates';
import {
  chapterReadState,
  dayCompletionPct,
  dayUnreadVerseIds,
  firstUnfinishedChapter,
  resumePoint,
  unreadVerseIds,
  applyPending,
} from '../../lib/planDay';
import { belongsTo, getPendingReads } from '../../lib/offlineQueue';
import { logger } from '../../lib/logger';
import { useAuthContext, useSync } from '../../components/providers/AuthProvider';
import { useVerseRead } from '../../hooks/useVerseRead';
import { TodayCard } from '../../components/reader/TodayCard';
import { ChapterGrid, type ChapterGridItem } from '../../components/reader/ChapterGrid';
import { VerseSelectorModal } from '../../components/modals/VerseSelectorModal';
import { GuestBackupNudge, shouldShowNudge } from '../../components/reader/GuestBackupNudge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { RetryButton } from '../../components/ui/RetryButton';
import { buildJwLink, buildJwVerseLink } from '../../lib/jwLink';

const NUDGE_CHAPTER_THRESHOLD = 10;

function parseDay(raw: string | null): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

const mutedText: React.CSSProperties = {
  fontFamily: 'var(--font-headline)',
  color: 'var(--color-text-muted)',
  fontSize: '0.9375rem',
  textTransform: 'lowercase',
};

/** Matches RetryButton, for EmptyState actions that navigate instead. */
const actionLinkStyle: React.CSSProperties = {
  fontFamily: 'var(--font-headline)',
  fontSize: '0.875rem',
  color: 'var(--color-primary)',
  textTransform: 'lowercase',
  padding: 'var(--space-2) var(--space-4)',
};

const softCard: React.CSSProperties = {
  padding: 'var(--space-4)',
  border: '1px solid var(--color-outline)',
  borderRadius: 'var(--radius-lg)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-3)',
};

const dateInputStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.875rem',
  color: 'var(--color-text-primary)',
  background: 'var(--color-bg-elevated)',
  border: '1px solid var(--color-outline)',
  borderRadius: 'var(--radius-md)',
  padding: 'var(--space-2) var(--space-3)',
  minHeight: '2.5rem',
};

/** The day's one jw.org link: the first unread verse of the first unfinished chapter. */
function jwReadLink(day: PlanDayView): { href: string; text: string; label: string } | undefined {
  const point = resumePoint(day);
  if (!point) return undefined;
  const { chapter, verseNumber } = point;
  const name = `${chapter.bookName.toLowerCase()} ${chapter.chapterNumber}`;
  try {
    return verseNumber
      ? {
          href: buildJwVerseLink(chapter.book, chapter.chapterNumber, verseNumber),
          text: `${name}:${verseNumber} on jw.org`,
          label: `continue at ${name}:${verseNumber} on jw.org (opens in new tab)`,
        }
      : {
          href: buildJwLink(chapter.book, chapter.chapterNumber),
          text: `${name} on jw.org`,
          label: `read ${name} on jw.org (opens in new tab)`,
        };
  } catch {
    return undefined; // unknown book code
  }
}

export function ReadPageClient() {
  const { auth, userKey, isProvisioning, provisionFailed, retryProvision } = useAuthContext();
  const { hasPermanentFailure, isPersistent, flush } = useSync();
  const queryClient = useQueryClient();

  // ── Reading that hasn't synced: how much, and "retry now" ─────────────────
  const { data: waitingVerses = 0, refetch: refetchWaiting } = useQuery({
    queryKey: ['sync-waiting', userKey],
    queryFn: async () =>
      (await getPendingReads())
        .filter((item) => belongsTo(item.owner, userKey))
        .reduce((n, item) => n + item.verseIds.length, 0),
    enabled: hasPermanentFailure && auth !== null,
    refetchInterval: 15_000,
  });
  const [isRetryingSync, setIsRetryingSync] = useState(false);
  async function retrySync() {
    setIsRetryingSync(true);
    try {
      await flush();
    } finally {
      setIsRetryingSync(false);
      void refetchWaiting();
    }
  }
  const searchParams = useSearchParams();
  const router = useRouter();
  const requestedDay = parseDay(searchParams?.get('day') ?? null);

  // ── User profile (plan + start date) ──────────────────────────────────────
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

  // ── The plan day being shown ──────────────────────────────────────────────
  const dayKey = queryKeys.planDay(userKey, requestedDay ?? 'today');
  const {
    data: planDay,
    isLoading: planLoading,
    isError: planError,
    error: planErrorDetail,
    isFetching: planFetching,
    refetch: refetchPlan,
  } = useQuery<PlanDayView>({
    queryKey: dayKey,
    queryFn: async () => {
      const day =
        requestedDay !== null
          ? await getPlanDay(me!.planId!, requestedDay, auth!)
          : await getPlanToday(auth!);
      // Changes still waiting to sync win over the server's older state.
      const pending = (await getPendingReads()).filter((item) => belongsTo(item.owner, userKey));
      return applyPending(day, pending);
    },
    enabled: auth !== null && (requestedDay === null || !!me?.planId),
    staleTime: 60_000,
  });

  const { markRead, markUnread } = useVerseRead(dayKey);

  // ── Start date (onboarding) ───────────────────────────────────────────────
  const setStartDate = useMutation({
    mutationFn: (date: string) => updateUser({ planStartDate: date }, auth!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['me'] });
      void queryClient.invalidateQueries({ queryKey: ['plan'] });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
  });

  // ── Guest backup nudge ────────────────────────────────────────────────────
  const sessionChaptersRead = useRef(0);
  const [showNudge, setShowNudge] = useState(false);
  function countChapters(n: number) {
    sessionChaptersRead.current += n;
    if (
      auth?.type === 'guest' &&
      sessionChaptersRead.current >= NUDGE_CHAPTER_THRESHOLD &&
      shouldShowNudge()
    ) {
      setShowNudge(true);
    }
  }

  // ── Verse selector modal ──────────────────────────────────────────────────
  const [modal, setModal] = useState<{ chapterId: number; isOpen: boolean } | null>(null);
  const modalChapter: PlanDayChapter | undefined = planDay?.chapters.find(
    (c) => c.chapterId === modal?.chapterId,
  );

  // ── Derived view state ────────────────────────────────────────────────────
  const chapterItems = useMemo(
    (): ChapterGridItem[] =>
      (planDay?.chapters ?? []).map((c) => ({
        chapterId: c.chapterId,
        chapterNumber: c.chapterNumber,
        book: c.book,
        bookName: c.bookName,
        readState: chapterReadState(c),
        versesRead: c.readVerseIds.length,
        totalVerses: c.verseIds.length,
      })),
    [planDay],
  );
  const completionPct = planDay ? dayCompletionPct(planDay) : 0;
  const isComplete = !!planDay && planDay.chapters.length > 0 && completionPct >= 100;
  const readLink = planDay ? jwReadLink(planDay) : undefined;

  // ── Handlers ──────────────────────────────────────────────────────────────
  function findChapter(chapterId: number) {
    return planDay?.chapters.find((c) => c.chapterId === chapterId);
  }

  function handleTap(item: ChapterGridItem) {
    const chapter = findChapter(item.chapterId);
    if (!chapter) return;
    logger.action('chapter:tap', { chapterId: chapter.chapterId, state: item.readState });
    if (item.readState === 'read') {
      markUnread(chapter.verseIds); // tapping a read chapter undoes it
    } else {
      markRead(unreadVerseIds(chapter));
      countChapters(1);
    }
  }

  function handleLongPress(item: ChapterGridItem) {
    setModal({ chapterId: item.chapterId, isOpen: true });
  }

  /** "choose verses": opens the picker on the chapter where reading stopped. */
  function openVersePicker() {
    const chapter = planDay ? firstUnfinishedChapter(planDay) ?? planDay.chapters[0] : undefined;
    if (chapter) setModal({ chapterId: chapter.chapterId, isOpen: true });
  }

  /** The day's chapter next to the open one, for the picker's arrows. */
  function neighbourChapter(step: -1 | 1) {
    if (!planDay || !modalChapter) return undefined;
    const i = planDay.chapters.findIndex((c) => c.chapterId === modalChapter.chapterId);
    const c = planDay.chapters[i + step];
    if (!c) return undefined;
    return {
      name: `${c.bookName.toLowerCase()} ${c.chapterNumber}`,
      onSelect: () => setModal({ chapterId: c.chapterId, isOpen: true }),
    };
  }

  function closeModal() {
    setModal((m) => (m ? { ...m, isOpen: false } : null));
  }

  function handleMarkFull() {
    if (!modalChapter) return;
    markRead(unreadVerseIds(modalChapter));
    countChapters(1);
    closeModal();
  }

  /** Marks the selected verse range read (earlier reads are kept). */
  function handleSaveRange(startVerse: number, endVerse: number) {
    if (!modalChapter) return;
    const read = new Set(modalChapter.readVerseIds);
    const ids = modalChapter.verseIds.filter((id, i) => {
      const num = modalChapter.verseNumbers[i]!;
      return num >= startVerse && num <= endVerse && !read.has(id);
    });
    markRead(ids);
    closeModal();
  }

  function handleMarkDayComplete() {
    if (!planDay) return;
    const ids = dayUnreadVerseIds(planDay);
    logger.action('day:complete', { day: planDay.dayNumber, verses: ids.length });
    markRead(ids);
    countChapters(planDay.chapters.filter((c) => chapterReadState(c) !== 'read').length);
  }

  // ── Loading / error states ────────────────────────────────────────────────
  if (auth === null) {
    return provisionFailed ? (
      <EmptyState
        title="we couldn't reach lectio just now"
        description="check your connection — your reading will be here"
        action={<RetryButton onRetry={retryProvision} />}
      />
    ) : (
      <EmptyState title={isProvisioning ? 'setting up your reading…' : 'loading…'} />
    );
  }

  // A specific day needs the plan id from /auth/me first.
  if (requestedDay !== null && meError && !planDay) {
    return (
      <EmptyState
        title="this reading couldn't load"
        description="check your connection and try again"
        action={<RetryButton onRetry={() => void refetchMe()} isRetrying={meFetching} />}
      />
    );
  }

  if (planError && !planDay) {
    const notInPlan =
      planErrorDetail instanceof ApiError && planErrorDetail.code === 'PLAN_DAY_NOT_FOUND';
    return notInPlan ? (
      <EmptyState
        title={`day ${requestedDay ?? ''} isn't part of your plan`}
        action={
          <Link href="/read" style={actionLinkStyle}>
            back to today
          </Link>
        }
      />
    ) : (
      <EmptyState
        title="this reading couldn't load"
        description="check your connection and try again"
        action={<RetryButton onRetry={() => void refetchPlan()} isRetrying={planFetching} />}
      />
    );
  }

  if (planLoading || !planDay) {
    return (
      <div style={{ padding: 'var(--space-8) var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }} aria-busy="true">
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        {[140, 200].map((h, i) => (
          <div
            key={i}
            style={{
              height: h,
              borderRadius: 'var(--radius-xl)',
              backgroundColor: 'var(--color-bg-surface)',
              animation: 'pulse 1.4s ease-in-out infinite',
            }}
          />
        ))}
      </div>
    );
  }

  const modalReadNums = new Set(
    (modalChapter?.verseNumbers ?? []).filter((_, i) =>
      modalChapter!.readVerseIds.includes(modalChapter!.verseIds[i]!),
    ),
  );

  return (
    <>
      <div
        className="page"
        style={{
          paddingTop: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-6)',
        }}
      >
        {hasPermanentFailure && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-3)',
              padding: 'var(--space-3) var(--space-4)',
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--color-tertiary-fixed)',
            }}
          >
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '0.875rem', color: 'var(--color-text-primary)' }}>
              {waitingVerses > 0
                ? `${waitingVerses} ${waitingVerses === 1 ? 'verse' : 'verses'} waiting to sync`
                : 'some reading is waiting to sync'}
              <span style={{ display: 'block', color: 'var(--color-text-secondary)', fontSize: '0.8125rem' }}>
                {isPersistent
                  ? 'saved on this device \u2014 lectio keeps trying'
                  : 'keep lectio open \u2014 it keeps trying'}
              </span>
            </p>
            <Button variant="ghost" size="sm" onClick={() => { void retrySync(); }} disabled={isRetryingSync}>
              {isRetryingSync ? 'trying\u2026' : 'retry now'}
            </Button>
          </div>
        )}

        {me?.planStartDate === null && (
          <div style={softCard}>
            <p style={{ ...mutedText, color: 'var(--color-text-secondary)', margin: 0 }}>
              when would you like day 1 to be? lectio uses it to show today&apos;s reading.
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setStartDate.mutate(localDateString())}
                disabled={setStartDate.isPending}
              >
                {setStartDate.isPending ? 'saving…' : 'start today'}
              </Button>
              <span style={{ ...mutedText, fontSize: '0.875rem' }}>or</span>
              <input
                type="date"
                aria-label="pick another date for day 1"
                disabled={setStartDate.isPending}
                max={localDateString()}
                onChange={(e) => {
                  if (isPlausibleStartDate(e.target.value)) setStartDate.mutate(e.target.value);
                }}
                style={dateInputStyle}
              />
            </div>
            {setStartDate.isError && (
              <p role="status" style={{ ...mutedText, fontSize: '0.8125rem', margin: 0 }}>
                that didn&apos;t save — try again in a moment
              </p>
            )}
          </div>
        )}

        <TodayCard
          dayNumber={planDay.dayNumber}
          totalDays={planDay.totalDays}
          label={planDay.label}
          completionPct={completionPct}
          isComplete={isComplete}
          isToday={planDay.isToday}
          dayHref={(n) => `/read?day=${n}`}
          todayHref="/read"
          onMarkDayComplete={handleMarkDayComplete}
          readLink={readLink}
        />

        {showNudge && (
          <GuestBackupNudge
            onDismiss={() => setShowNudge(false)}
            onSignIn={() => {
              setShowNudge(false);
              router.push('/login');
            }}
          />
        )}

        {chapterItems.length > 0 && (
          <section aria-labelledby="chapters-heading">
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
              <h2
                id="chapters-heading"
                style={{
                  fontFamily: 'var(--font-headline)',
                  fontSize: '1.125rem',
                  fontWeight: 700,
                  color: 'var(--color-text-primary)',
                  letterSpacing: '-0.01em',
                  margin: 0,
                }}
              >
                chapters
              </h2>
              <Button
                variant="text"
                size="sm"
                onClick={openVersePicker}
                style={{ marginRight: 'calc(-1 * var(--space-4))' }}
              >
                choose verses
              </Button>
            </div>
            <p style={{ ...mutedText, fontSize: '0.875rem', margin: '0 0 var(--space-4)' }}>
              tap a chapter once you&rsquo;ve read it, tap again to undo
            </p>
            <ChapterGrid chapters={chapterItems} onTap={handleTap} onLongPress={handleLongPress} />
          </section>
        )}
      </div>

      {modal && modalChapter && (
        <VerseSelectorModal
          isOpen={modal.isOpen}
          chapterName={`${modalChapter.bookName.toLowerCase()} ${modalChapter.chapterNumber}`}
          totalVerses={modalChapter.verseNumbers[modalChapter.verseNumbers.length - 1] ?? modalChapter.verseIds.length}
          readVerseNumbers={modalReadNums}
          previousChapter={neighbourChapter(-1)}
          nextChapter={neighbourChapter(1)}
          onMarkFull={handleMarkFull}
          onSaveRange={handleSaveRange}
          onClose={closeModal}
          onExited={() => setModal(null)}
        />
      )}
    </>
  );
}
