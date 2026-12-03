/**
 * localWrites.ts — remembers when THIS tab last wrote reading progress.
 *
 * Realtime sends an event for every verse_reads insert, including the ones
 * this tab just made. The sync queue already refreshes after its own writes,
 * so realtime events that arrive right after a local write are skipped
 * instead of refetching everything a second time.
 */
const ECHO_WINDOW_MS = 3_000;

let lastLocalWriteAt = 0;

export function noteLocalWrite(at: number = Date.now()): void {
  lastLocalWriteAt = at;
}

/** True if a realtime event at `at` is most likely the echo of our own write. */
export function isLikelyOwnEcho(at: number = Date.now()): boolean {
  return at - lastLocalWriteAt < ECHO_WINDOW_MS;
}
