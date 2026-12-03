/**
 * auth.guard.ts
 *
 * Resolves the calling user from one of two sources:
 *   1. Authorization: Bearer <token>  — Supabase JWT (signed-in user)
 *   2. X-Guest-Token: <uuid>          — guest user looked up in users table
 *
 * Attaches { id: string } to request.user on success.
 * Throws UnauthorizedException with code UNAUTHORIZED if neither header resolves.
 *
 * IMPORTANT: If the guest_token is not found, return 401 — never 400.
 * The client must not know whether the token format was valid.
 *
 * Speed: JWTs are verified with getClaims — locally against the project's
 * cached signing keys when it uses asymmetric keys, falling back to the Auth
 * server otherwise. A credential that resolved is remembered for up to a
 * minute (never past the JWT's expiry), so a screen's burst of requests costs
 * one check, not one per request. Trade-off: a signed-out token or archived
 * guest can keep working for at most that minute.
 */
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { InjectSupabase } from '../supabase/inject-supabase.decorator';
import { SupabaseProvider } from '../supabase/supabase.provider';
import { dbError } from '../common/db-errors';

const CACHE_TTL_MS = 60_000;
const CACHE_MAX_ENTRIES = 5_000;

/** Recently verified credentials → user id. */
export class CredentialCache {
  private readonly entries = new Map<string, { userId: string; expiresAt: number }>();

  get(key: string, now = Date.now()): string | null {
    const hit = this.entries.get(key);
    if (!hit) return null;
    if (hit.expiresAt <= now) {
      this.entries.delete(key);
      return null;
    }
    return hit.userId;
  }

  set(key: string, userId: string, expiresAt: number): void {
    if (this.entries.size >= CACHE_MAX_ENTRIES) {
      // A Map iterates in insertion order: drop the oldest entry.
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, { userId, expiresAt });
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly cache = new CredentialCache();

  constructor(@InjectSupabase() private readonly supabase: SupabaseProvider) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: { id: string } }>();

    const authHeader = request.headers['authorization'];
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const userId = await this.fromBearer(authHeader.slice(7));
      if (userId) {
        request.user = { id: userId };
        return true;
      }
    }

    const guestToken = request.headers['x-guest-token'];
    if (typeof guestToken === 'string' && guestToken.length > 0) {
      const userId = await this.fromGuestToken(guestToken);
      if (userId) {
        request.user = { id: userId };
        return true;
      }
    }

    throw new UnauthorizedException({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  }

  private async fromBearer(token: string): Promise<string | null> {
    const key = `b:${token}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const { data, error } = await this.supabase.getClient().auth.getClaims(token);
    const sub = data?.claims.sub;
    // No sub = not a user token (e.g. the anon or service key).
    if (error || typeof sub !== 'string' || !sub) return null;

    const now = Date.now();
    const exp = typeof data.claims.exp === 'number' ? data.claims.exp * 1000 : now + CACHE_TTL_MS;
    this.cache.set(key, sub, Math.min(now + CACHE_TTL_MS, exp));
    return sub;
  }

  private async fromGuestToken(guestToken: string): Promise<string | null> {
    const key = `g:${guestToken}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const { data, error } = await this.supabase
      .getClient()
      .from('users')
      .select('id')
      .eq('guest_token', guestToken)
      .is('archived_at', null)
      .maybeSingle();
    // A failed lookup is a server error, not "unknown guest": a 401 tells the
    // app the guest is gone for good and makes it start a new one.
    if (error) dbError('AUTH_LOOKUP_FAILED', error);
    if (!data) return null;

    const userId = (data as { id: string }).id;
    this.cache.set(key, userId, Date.now() + CACHE_TTL_MS);
    return userId;
  }
}
