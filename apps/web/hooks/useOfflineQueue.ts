'use client';

/**
 * useOfflineQueue.ts — records reading changes and syncs them to the API.
 *
 * Mounted ONCE, app-wide, by AuthProvider.
 *
 * record(op, verseIds): queue the change (tagged with the current user), then
 * try to sync. Every reading write goes through here.
 *
 * Flush strategy:
 *   - Only the current user's changes are sent (see belongsTo): after a
 *     sign-out, another account's unsynced changes wait for that account.
 *   - Items are sent in the order they were queued (mark/unmark order matters).
 *   - Each item is split into requests of ≤ 500 verse ids.
 *   - Transient failures (network, 5xx, 401, 408, 429) are retried with
 *     backoff; if still failing the flush stops and retries later (on the
 *     `online` event, on the next local change, or every 30 s).
 *   - Requests the server rejects outright (other 4xx) can never succeed:
 *     they are dropped instead of blocking the queue forever.
 *   - One flush at a time per tab, and one per browser via the Web Locks API
 *     where available, so two open tabs never send the same items in
 *     interleaved order.
 */
import { useEffect, useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthContext } from '../lib/api';
import { isTransient, markVersesRead, unmarkVersesRead, userKey } from '../lib/api';
import {
  belongsTo,
  enqueue,
  getPendingReads,
  isQueuePersistent,
  removeItems,
  type PendingRead,
  type QueueOp,
} from '../lib/offlineQueue';
import { noteLocalWrite } from '../lib/localWrites';
import { logger } from '../lib/logger';

const CHUNK_SIZE = 500;
const MAX_RETRIES = 3;
const RETRY_INTERVAL_MS = 30_000;

export interface UseOfflineQueueResult {
  /** True while queued changes could not be synced (they are kept and retried). */
  hasPermanentFailure: boolean;
  /** False when the device database is unavailable and changes live in memory only. */
  isPersistent: boolean;
  /** Queue a reading change for the current user and try to sync it. */
  record: (op: QueueOp, verseIds: number[]) => Promise<void>;
  /** Try to sync now. Safe to call any time. */
  flush: () => Promise<void>;
}

async function sendItem(item: PendingRead, auth: AuthContext): Promise<void> {
  for (let i = 0; i < item.verseIds.length; i += CHUNK_SIZE) {
    const chunk = item.verseIds.slice(i, i + CHUNK_SIZE);
    if (item.op === 'unmark') await unmarkVersesRead(chunk, auth);
    else await markVersesRead(chunk, auth, item.queuedAt);
    noteLocalWrite();
  }
}

/** Runs `fn` while holding a browser-wide lock (falls back to no lock). */
async function withSyncLock(fn: () => Promise<void>): Promise<void> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  if (locks?.request) await locks.request('lectio-sync', fn);
  else await fn();
}

export function useOfflineQueue(auth: AuthContext | null): UseOfflineQueueResult {
  const queryClient = useQueryClient();
  const isFlushing = useRef(false);
  const flushAgain = useRef(false);
  const [hasPermanentFailure, setHasPermanentFailure] = useState(false);
  const user = auth ? userKey(auth) : null;

  const flush = useCallback(async (): Promise<void> => {
    if (!auth || !user) return;
    if (isFlushing.current) {
      flushAgain.current = true;
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    isFlushing.current = true;
    let syncedAny = false;
    try {
      await withSyncLock(async () => {
        do {
          flushAgain.current = false;
          const pending = (await getPendingReads()).filter((item) => belongsTo(item.owner, user));
          for (const item of pending) {
            let done = false;
            for (let attempt = 1; attempt <= MAX_RETRIES && !done; attempt++) {
              try {
                await sendItem(item, auth);
                done = true;
              } catch (err) {
                if (!isTransient(err)) {
                  logger.error('sync:item-rejected', err);
                  done = true; // can never succeed — drop it
                  break;
                }
                if (attempt < MAX_RETRIES) {
                  await new Promise((r) => setTimeout(r, 1000 * 2 ** (attempt - 1)));
                }
              }
            }
            if (!done) {
              setHasPermanentFailure(true);
              return; // keep order: stop here, retry later
            }
            await removeItems([item.id]);
            syncedAny = true;
          }
        } while (flushAgain.current);
        setHasPermanentFailure(false);
      });
    } finally {
      isFlushing.current = false;
      if (syncedAny) {
        void queryClient.invalidateQueries({ queryKey: ['progress'] });
        void queryClient.invalidateQueries({ queryKey: ['plan'] });
      }
    }
  }, [auth, user, queryClient]);

  const record = useCallback(
    async (op: QueueOp, verseIds: number[]): Promise<void> => {
      if (!verseIds.length) return;
      const { dropped } = await enqueue(op, verseIds, user);
      if (dropped) logger.error('reading:queue-full', { op, count: verseIds.length });
      await flush();
    },
    [user, flush],
  );

  useEffect(() => {
    const onOnline = () => void flush();
    window.addEventListener('online', onOnline);
    void flush(); // covers page reloads with a non-empty queue
    const timer = setInterval(() => void flush(), RETRY_INTERVAL_MS);
    return () => {
      window.removeEventListener('online', onOnline);
      clearInterval(timer);
    };
  }, [flush]);

  return { hasPermanentFailure, isPersistent: isQueuePersistent(), record, flush };
}
