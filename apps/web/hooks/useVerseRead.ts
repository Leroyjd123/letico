'use client';

/**
 * useVerseRead.ts — every reading-progress write from the read screen.
 *
 *   1. Optimistic update of the plan-day query the screen is rendering, so the
 *      tile changes instantly.
 *   2. Hand the change to the app-wide sync queue (useSync().record), which
 *      stores it on the device, tags it with the current user and syncs it.
 *
 * The plan-day query re-applies still-queued changes to every fetch
 * (applyPending), so a refetch or reload before the sync finishes never shows
 * the old state. Verse ids come from the plan-day response, so marking works
 * offline too.
 */
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import type { PlanDayView } from '@lectio/types';
import type { QueueOp } from '../lib/offlineQueue';
import { applyToDay } from '../lib/planDay';
import { logger } from '../lib/logger';
import { useSync } from '../components/providers/AuthProvider';

export interface UseVerseReadResult {
  markRead: (verseIds: number[]) => void;
  markUnread: (verseIds: number[]) => void;
}

export function useVerseRead(planDayKey: QueryKey | null): UseVerseReadResult {
  const queryClient = useQueryClient();
  const { record } = useSync();

  function submit(op: QueueOp, verseIds: number[]): void {
    if (!verseIds.length) return;
    logger.action(`reading:${op}`, { verseCount: verseIds.length });

    if (planDayKey) {
      void queryClient.cancelQueries({ queryKey: planDayKey });
      queryClient.setQueryData<PlanDayView>(planDayKey, (day) =>
        day ? applyToDay(day, op, verseIds) : day,
      );
    }

    record(op, verseIds).catch((err: unknown) => logger.error(`reading:${op}:failed`, err));
  }

  return {
    markRead: (ids) => submit('mark', ids),
    markUnread: (ids) => submit('unmark', ids),
  };
}
