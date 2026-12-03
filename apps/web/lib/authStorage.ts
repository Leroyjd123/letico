/**
 * authStorage.ts — the one place that knows where the guest token lives.
 *
 * localStorage when the browser allows it; otherwise the token is kept in
 * memory, so a guest still works for as long as the tab stays open.
 */
const GUEST_TOKEN_KEY = 'lectio_guest_token';

let memoryToken: string | null = null;

export function getGuestToken(): string | null {
  try {
    return localStorage.getItem(GUEST_TOKEN_KEY) ?? memoryToken;
  } catch {
    return memoryToken;
  }
}

export function setGuestToken(token: string): void {
  memoryToken = token;
  try {
    localStorage.setItem(GUEST_TOKEN_KEY, token);
  } catch {
    // storage unavailable (blocked / private mode) — memory only
  }
}

export function clearGuestToken(): void {
  memoryToken = null;
  try {
    localStorage.removeItem(GUEST_TOKEN_KEY);
  } catch {
    // ignore
  }
}
