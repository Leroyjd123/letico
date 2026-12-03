/**
 * supabase.ts — browser-side Supabase client factory
 *
 * Uses @supabase/ssr for cookie-based session management compatible
 * with Next.js App Router Server Components.
 *
 * Only use this client for:
 * - Reading the current session / access token on the client
 * - Subscribing to auth state changes and Realtime
 *
 * Never use this client to write to verse_reads — always go through
 * the NestJS API (POST /progress/verses) which uses the service role key.
 */
import { createBrowserClient } from '@supabase/ssr';

type BrowserClient = ReturnType<typeof createBrowserClient>;

let browserClient: BrowserClient | null | undefined;

/**
 * Returns a singleton browser Supabase client, or null when it cannot be
 * created in this browser. (With site storage blocked, the Realtime client
 * throws a SecurityError while being constructed; the app then keeps working
 * as a guest instead of crashing.)
 *
 * Missing env vars still throw: that is a deployment mistake, not a browser
 * setting, and should fail loudly.
 */
export function getBrowserSupabaseClient(): BrowserClient | null {
  if (browserClient !== undefined) return browserClient;

  const url = process.env['NEXT_PUBLIC_SUPABASE_URL'];
  const anonKey = process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'];
  if (!url || !anonKey) {
    throw new Error(
      'Missing required env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.',
    );
  }

  try {
    browserClient = createBrowserClient(url, anonKey);
  } catch {
    browserClient = null;
  }
  return browserClient;
}
