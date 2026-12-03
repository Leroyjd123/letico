import { renderHook, act } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useOfflineQueue } from '../hooks/useOfflineQueue';
import { ApiError, isTransient } from '../lib/api';
import {
  belongsTo,
  enqueue,
  getPendingReads,
  isQueuePersistent,
  removeItems,
  resetQueueForTests,
} from '../lib/offlineQueue';

jest.mock('../lib/supabase', () => ({}));

const mockMark = jest.fn();
const mockUnmark = jest.fn();
jest.mock('../lib/api', () => {
  const actual = jest.requireActual('../lib/api');
  return {
    ...actual,
    markVersesRead: (...a: unknown[]) => mockMark(...a),
    unmarkVersesRead: (...a: unknown[]) => mockUnmark(...a),
  };
});

// jsdom has no IndexedDB, so these tests exercise the in-memory fallback —
// exactly what runs when a browser blocks or loses IndexedDB.
beforeEach(() => {
  resetQueueForTests();
  mockMark.mockReset().mockResolvedValue({ inserted: 1, alreadyRead: 0 });
  mockUnmark.mockReset().mockResolvedValue({ removed: 1 });
});

describe('offline sync error classification', () => {
  it('retries network failures, 5xx, 401, 408 and 429', () => {
    expect(isTransient(new TypeError('Failed to fetch'))).toBe(true);
    for (const status of [500, 502, 503, 401, 408, 429]) {
      expect(isTransient(new ApiError('X', status, 'x'))).toBe(true);
    }
  });

  it('drops requests the server rejects outright so they cannot block the queue', () => {
    for (const status of [400, 403, 404, 422]) {
      expect(isTransient(new ApiError('X', status, 'x'))).toBe(false);
    }
  });
});

describe('reading-change queue', () => {
  it('keeps working in memory when IndexedDB is unavailable', async () => {
    const { dropped } = await enqueue('mark', [1, 2], 'g:a');
    expect(dropped).toBe(false);
    expect(isQueuePersistent()).toBe(false);
    expect(await getPendingReads()).toEqual([
      expect.objectContaining({ op: 'mark', verseIds: [1, 2], owner: 'g:a' }),
    ]);
  });

  it('stores quick changes in the order they were made', async () => {
    await Promise.all([
      enqueue('mark', [1], 'g:a'),
      enqueue('unmark', [1], 'g:a'),
      enqueue('mark', [2], 'g:a'),
    ]);
    expect((await getPendingReads()).map((i) => `${i.op}:${i.verseIds[0]}`)).toEqual([
      'mark:1',
      'unmark:1',
      'mark:2',
    ]);
  });

  it('removes items once synced', async () => {
    const a = await enqueue('mark', [1], 'g:a');
    await enqueue('mark', [2], 'g:a');
    await removeItems([a.id]);
    expect((await getPendingReads()).map((i) => i.verseIds[0])).toEqual([2]);
  });

  it('only lets a change be sent by the user who made it (or their account, for a guest)', () => {
    expect(belongsTo('g:a', 'g:a')).toBe(true);
    expect(belongsTo(null, 'g:a')).toBe(true); // queued before owners existed
    expect(belongsTo('g:a', 'u:1')).toBe(true); // guest signed in on this device
    expect(belongsTo('u:1', 'g:b')).toBe(false); // signed out: stays with the account
    expect(belongsTo('u:1', 'u:2')).toBe(false); // another account
    expect(belongsTo('g:a', 'g:b')).toBe(false);
  });
});

describe('useOfflineQueue', () => {
  function setup(auth: Parameters<typeof useOfflineQueue>[0]) {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);
    return renderHook(() => useOfflineQueue(auth), { wrapper });
  }

  it("sends the current user's changes in order and leaves other accounts' alone", async () => {
    await enqueue('mark', [9], 'u:other');
    const guest = { type: 'guest' as const, guestToken: 'a' };
    const { result } = setup(guest);
    await act(async () => {
      await result.current.record('mark', [1, 2]);
      await result.current.record('unmark', [2]);
    });

    expect(mockMark).toHaveBeenCalledTimes(1);
    expect(mockMark).toHaveBeenCalledWith([1, 2], guest, expect.any(String));
    expect(mockUnmark).toHaveBeenCalledWith([2], guest);
    expect(mockMark.mock.invocationCallOrder[0]).toBeLessThan(mockUnmark.mock.invocationCallOrder[0]!);
    // the other account's change is still waiting for that account
    expect((await getPendingReads()).map((i) => i.owner)).toEqual(['u:other']);
  });

  it('drops a change the server rejects and keeps going', async () => {
    mockMark.mockRejectedValueOnce(new ApiError('INVALID_REFERENCE', 400, 'bad'));
    const { result } = setup({ type: 'guest', guestToken: 'a' });
    await act(async () => {
      await result.current.record('mark', [999]);
    });
    expect(await getPendingReads()).toEqual([]);
    expect(result.current.hasPermanentFailure).toBe(false);
  });
});
