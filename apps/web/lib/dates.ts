/** Today's date (YYYY-MM-DD) in the reader's local time zone. */
export function localDateString(at: Date = new Date()): string {
  const y = at.getFullYear();
  const m = String(at.getMonth() + 1).padStart(2, '0');
  const d = String(at.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * True for a whole YYYY-MM-DD date from 2000 to next year. A date field being
 * typed into reports half-typed years (0002-…, 0020-…) on the way to the real
 * one; those must never be saved.
 */
export function isPlausibleStartDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return false;
  const year = Number(value.slice(0, 4));
  return year >= 2000 && year <= new Date().getFullYear() + 1;
}
