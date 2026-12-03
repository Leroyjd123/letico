import { InternalServerErrorException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { AuthGuard, CredentialCache } from './auth.guard';
import { mockSupabase, mockProvider, type RecordedQuery } from '../testing/mock-supabase';
import type { SupabaseProvider } from '../supabase/supabase.provider';

function context(headers: Record<string, string>) {
  const request: { headers: Record<string, string>; user?: { id: string } } = { headers };
  const ctx = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
  return { ctx, request };
}

function setup(guestRow: { id: string } | null | 'db-down' = { id: 'guest-user' }) {
  const db = mockSupabase({
    from: (q: RecordedQuery) =>
      guestRow === 'db-down' ? { error: { message: 'down' } } : q.table === 'users' ? { data: guestRow } : {},
  });
  const guard = new AuthGuard(mockProvider(db.client) as unknown as SupabaseProvider);
  return { guard, db };
}

const inAnHour = () => Math.floor(Date.now() / 1000) + 3600;

describe('AuthGuard', () => {
  it('accepts a verified JWT and checks it only once for a burst of requests', async () => {
    const { guard, db } = setup();
    db.client.auth.getClaims.mockResolvedValue({ data: { claims: { sub: 'user-1', exp: inAnHour() } }, error: null });

    for (let i = 0; i < 3; i++) {
      const { ctx, request } = context({ authorization: 'Bearer jwt-1' });
      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(request.user).toEqual({ id: 'user-1' });
    }
    expect(db.client.auth.getClaims).toHaveBeenCalledTimes(1);
    expect(db.client.auth.getClaims).toHaveBeenCalledWith('jwt-1');
    expect(db.client.auth.getUser).not.toHaveBeenCalled();
  });

  it('rejects a token without a user (anon / service keys) and an invalid one', async () => {
    const { guard, db } = setup(null);
    db.client.auth.getClaims
      .mockResolvedValueOnce({ data: { claims: { role: 'anon', exp: inAnHour() } }, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'bad signature' } });
    await expect(guard.canActivate(context({ authorization: 'Bearer anon' }).ctx)).rejects.toThrow(UnauthorizedException);
    await expect(guard.canActivate(context({ authorization: 'Bearer forged' }).ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('never caches a token past its expiry', async () => {
    const { guard, db } = setup();
    db.client.auth.getClaims.mockResolvedValue({
      data: { claims: { sub: 'user-1', exp: Math.floor(Date.now() / 1000) - 1 } },
      error: null,
    });
    await guard.canActivate(context({ authorization: 'Bearer old' }).ctx);
    await guard.canActivate(context({ authorization: 'Bearer old' }).ctx);
    expect(db.client.auth.getClaims).toHaveBeenCalledTimes(2);
  });

  it('falls back to the guest token and remembers it', async () => {
    const { guard, db } = setup();
    for (let i = 0; i < 2; i++) {
      const { ctx, request } = context({ 'x-guest-token': 'g-1' });
      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(request.user).toEqual({ id: 'guest-user' });
    }
    expect(db.queries).toHaveLength(1);
    expect(db.queries[0]!.has('is')).toBe(true); // archived guests are refused
  });

  it('returns 401 for an unknown guest token', async () => {
    const { guard } = setup(null);
    await expect(guard.canActivate(context({ 'x-guest-token': 'nope' }).ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('reports a failed guest lookup as a server error, not as an unknown guest', async () => {
    const { guard } = setup('db-down');
    await expect(guard.canActivate(context({ 'x-guest-token': 'g-1' }).ctx)).rejects.toThrow(
      InternalServerErrorException,
    );
  });
});

describe('CredentialCache', () => {
  it('expires entries and drops the oldest when full', () => {
    const cache = new CredentialCache();
    cache.set('a', 'user-a', 1000);
    expect(cache.get('a', 999)).toBe('user-a');
    expect(cache.get('a', 1000)).toBeNull();

    for (let i = 0; i < 5000; i++) cache.set(`k${i}`, `u${i}`, Number.MAX_SAFE_INTEGER);
    cache.set('newest', 'u-new', Number.MAX_SAFE_INTEGER);
    expect(cache.get('k0')).toBeNull();
    expect(cache.get('k1')).toBe('u1');
    expect(cache.get('newest')).toBe('u-new');
  });
});
