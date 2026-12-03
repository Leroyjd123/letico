/**
 * planDay.ts — pure helpers over the PlanDayView returned by the API.
 * All chapter/day read state is derived here so it can be unit-tested.
 */
import type { PlanDayChapter, PlanDayView } from '@lectio/types';

export type ChapterReadState = 'read' | 'partial' | 'unread';

export function chapterReadState(chapter: PlanDayChapter): ChapterReadState {
  const read = chapter.readVerseIds.length;
  if (read === 0) return 'unread';
  return read >= chapter.verseIds.length ? 'read' : 'partial';
}

export function unreadVerseIds(chapter: PlanDayChapter): number[] {
  const read = new Set(chapter.readVerseIds);
  return chapter.verseIds.filter((id) => !read.has(id));
}

export function dayUnreadVerseIds(day: PlanDayView): number[] {
  return day.chapters.flatMap(unreadVerseIds);
}

export function dayCompletionPct(day: PlanDayView): number {
  const total = day.chapters.reduce((n, c) => n + c.verseIds.length, 0);
  const read = day.chapters.reduce((n, c) => n + c.readVerseIds.length, 0);
  return total > 0 ? Math.min(100, Math.round((read / total) * 100)) : 0;
}

/** First chapter of the day with something left to read (or the first chapter). */
export function firstUnfinishedChapter(day: PlanDayView): PlanDayChapter | undefined {
  return day.chapters.find((c) => chapterReadState(c) !== 'read') ?? day.chapters[0];
}

/**
 * Where to pick up this day's reading: the first unfinished chapter, and the
 * first unread verse in it when the chapter is already started (null when the
 * chapter is untouched or the whole day is read).
 */
export function resumePoint(
  day: PlanDayView,
): { chapter: PlanDayChapter; verseNumber: number | null } | undefined {
  const chapter = firstUnfinishedChapter(day);
  if (!chapter) return undefined;
  const read = new Set(chapter.readVerseIds);
  const i = chapter.verseIds.findIndex((id) => !read.has(id));
  return { chapter, verseNumber: i > 0 ? chapter.verseNumbers[i] ?? null : null };
}

/**
 * Returns a copy of the day with the given verses marked read or unread.
 * Used for optimistic updates — verses outside the day are ignored.
 */
export function applyToDay(day: PlanDayView, op: 'mark' | 'unmark', verseIds: number[]): PlanDayView {
  const changed = new Set(verseIds);
  const chapters = day.chapters.map((c) => {
    if (!c.verseIds.some((id) => changed.has(id))) return c;
    const read = new Set(c.readVerseIds);
    for (const id of c.verseIds) {
      if (!changed.has(id)) continue;
      if (op === 'mark') read.add(id);
      else read.delete(id);
    }
    return { ...c, readVerseIds: c.verseIds.filter((id) => read.has(id)) };
  });
  return {
    ...day,
    chapters,
    versesRead: chapters.reduce((n, c) => n + c.readVerseIds.length, 0),
  };
}

/**
 * Re-applies still-queued changes, in the order they were made, on top of a
 * day fetched from the API. A refetch or reload that lands before the sync
 * finishes then shows what the reader did, not the server's older state.
 * Replaying is idempotent, so changes the server already has are harmless.
 */
export function applyPending(
  day: PlanDayView,
  pending: ReadonlyArray<{ op: 'mark' | 'unmark'; verseIds: number[] }>,
): PlanDayView {
  return pending.reduce((d, item) => applyToDay(d, item.op, item.verseIds), day);
}
