import type { SupabaseClient } from '@supabase/supabase-js';
import { buildPassageLabel, resolveUserPlan } from './user-plan';
import { mockSupabase, type RecordedQuery } from '../testing/mock-supabase';

function fakeDb(planDays: number | null = 365) {
  return mockSupabase({
    from: (q: RecordedQuery) => {
      if (q.table === 'users') return { data: { plan_id: null, plan_start_date: '2026-01-01' } };
      if (q.table === 'plan_days') return { count: planDays };
      return {};
    },
    rpc: { default_plan_id: () => ({ data: 'plan-default' }) },
  });
}

describe('resolveUserPlan', () => {
  it('falls back to the default plan', async () => {
    const db = fakeDb();
    await expect(resolveUserPlan(db.client as unknown as SupabaseClient, 'u1')).resolves.toEqual({
      planId: 'plan-default',
      planStartDate: '2026-01-01',
      totalDays: 365,
    });
  });

  it('remembers the default plan and its length instead of asking every request', async () => {
    const db = fakeDb();
    const client = db.client as unknown as SupabaseClient;
    await resolveUserPlan(client, 'u1');
    await resolveUserPlan(client, 'u2');
    expect(db.client.rpc).toHaveBeenCalledTimes(1);
    expect(db.queries.filter((q) => q.table === 'plan_days')).toHaveLength(1);
    expect(db.queries.filter((q) => q.table === 'users')).toHaveLength(2); // per-user data is never cached
  });

  it('does not remember an empty plan', async () => {
    const db = fakeDb(0);
    const client = db.client as unknown as SupabaseClient;
    await resolveUserPlan(client, 'u1');
    await resolveUserPlan(client, 'u1');
    expect(db.queries.filter((q) => q.table === 'plan_days')).toHaveLength(2);
  });
});

describe('buildPassageLabel', () => {
  const gen = (chapter: number) => ({ bookName: 'Genesis', bookUsfm: 'GEN', chapter });
  it('labels single and multi-chapter days', () => {
    expect(buildPassageLabel(gen(1), gen(1))).toBe('genesis 1');
    expect(buildPassageLabel(gen(1), gen(3))).toBe('genesis 1–3');
  });
});
