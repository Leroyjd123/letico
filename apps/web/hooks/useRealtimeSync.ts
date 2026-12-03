'use client';

/**
 * useRealtimeSync.ts — refreshes progress when another device writes.
 *
 * Subscribes to Supabase Realtime INSERTs on verse_reads for the signed-in
 * user (guests have no Supabase session). Requires verse_reads in the
 * supabase_realtime publication (migration 002).
 *
 * Keyed on the stable user key, not the auth object, so hourly token
 * refreshes don't tear down and recreate the channel.
 *
 * Only INSERTs are delivered: Supabase cannot filter DELETE events by user,
 * so an "undo" on another device shows up on the next refetch (window focus
 * or the next sync) rather than instantly. Echoes of this tab's own writes are
 * ignored (see localWrites.ts).
 */
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthContext } from '../lib/api';
import { userKey } from '../lib/api';
import { getBrowserSupabaseClient } from '../lib/supabase';
import { isLikelyOwnEcho } from '../lib/localWrites';

export function useRealtimeSync(auth: AuthContext | null): void {
  const queryClient = useQueryClient();
  const isBearer = auth?.type === 'bearer';
  const key = userKey(auth);

  useEffect(() => {
    if (!isBearer) return;
    const userId = key.startsWith('u:') ? key.slice(2) : null;
    if (!userId) return;

    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const channel = supabase
      .channel(`verse-reads:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'verse_reads', filter: `user_id=eq.${userId}` },
        () => {
          // Our own writes echo back here; the sync queue already refreshed.
          if (isLikelyOwnEcho()) return;
          // A bulk mark arrives as many events — refresh once.
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            void queryClient.invalidateQueries({ queryKey: ['plan'] });
            void queryClient.invalidateQueries({ queryKey: ['progress'] });
          }, 500);
        },
      )
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [isBearer, key, queryClient]);
}
