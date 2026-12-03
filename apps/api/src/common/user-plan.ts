/**
 * user-plan.ts — one place that answers "which plan is this user on?".
 * Previously copy-pasted in three services, each matching the default plan
 * by its display name.
 */
import { NotFoundException } from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { dbError } from './db-errors';

export interface UserPlan {
  planId: string;
  planStartDate: string | null;
  totalDays: number;
}

/**
 * Plans are seeded reference data, so which plan is the default and how many
 * days a plan has are remembered for a few minutes instead of being asked on
 * every request. Kept per client, so each test's fake client starts empty.
 * Empty answers (no default yet, no days yet) are never remembered.
 */
const PLAN_FACT_TTL_MS = 5 * 60_000;
const planFacts = new WeakMap<object, Map<string, { value: unknown; expiresAt: number }>>();

async function remembered<T>(db: SupabaseClient, key: string, load: () => Promise<T>): Promise<T> {
  let facts = planFacts.get(db);
  if (!facts) planFacts.set(db, (facts = new Map()));
  const hit = facts.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;
  const value = await load();
  if (value) facts.set(key, { value, expiresAt: Date.now() + PLAN_FACT_TTL_MS });
  return value;
}

export function getDefaultPlanId(db: SupabaseClient): Promise<string | null> {
  return remembered(db, 'default', async () => {
    const { data, error } = await db.rpc('default_plan_id');
    if (error) dbError('PLAN_LOOKUP_FAILED', error);
    return (data as string | null) ?? null;
  });
}

export function getPlanTotalDays(db: SupabaseClient, planId: string): Promise<number> {
  return remembered(db, `days:${planId}`, async () => {
    const { count, error } = await db
      .from('plan_days')
      .select('id', { count: 'exact', head: true })
      .eq('plan_id', planId);
    if (error) dbError('PLAN_LOOKUP_FAILED', error);
    return count ?? 0;
  });
}

/** Resolves the user's plan (falling back to the default plan). Throws PLAN_NOT_FOUND. */
export async function resolveUserPlan(db: SupabaseClient, userId: string): Promise<UserPlan> {
  const { data: userRow, error } = await db
    .from('users')
    .select('plan_id, plan_start_date')
    .eq('id', userId)
    .is('archived_at', null)
    .maybeSingle();
  if (error) dbError('USER_LOOKUP_FAILED', error);

  const row = userRow as { plan_id: string | null; plan_start_date: string | null } | null;
  const planId = row?.plan_id ?? (await getDefaultPlanId(db));
  if (!planId) {
    throw new NotFoundException({ error: { code: 'PLAN_NOT_FOUND', message: 'no reading plan available' } });
  }
  return {
    planId,
    planStartDate: row?.plan_start_date ?? null,
    totalDays: await getPlanTotalDays(db, planId),
  };
}

/**
 * "genesis 1", "genesis 1–3" or, across books, "1 john 5 – jude 1": a range,
 * so a day that runs through books in between (2 and 3 john) doesn't read as
 * if it skipped them.
 */
export function buildPassageLabel(
  start: { bookName: string; bookUsfm: string; chapter: number },
  end: { bookName: string; bookUsfm: string; chapter: number },
): string {
  const startBook = start.bookName.toLowerCase();
  if (start.bookUsfm !== end.bookUsfm) {
    return `${startBook} ${start.chapter} – ${end.bookName.toLowerCase()} ${end.chapter}`;
  }
  if (start.chapter === end.chapter) return `${startBook} ${start.chapter}`;
  return `${startBook} ${start.chapter}–${end.chapter}`;
}
