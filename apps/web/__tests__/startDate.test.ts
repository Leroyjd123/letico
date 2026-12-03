import { isPlausibleStartDate } from '../app/settings/SettingsPageClient';

jest.mock('../lib/supabase', () => ({}));

describe('start date field', () => {
  const thisYear = new Date().getFullYear();

  it('accepts a complete date with a believable year', () => {
    expect(isPlausibleStartDate('2026-01-01')).toBe(true);
    expect(isPlausibleStartDate(`${thisYear + 1}-01-01`)).toBe(true);
  });

  it('ignores the half-typed years a date input emits while typing', () => {
    for (const v of ['0002-01-01', '0020-01-01', '0202-01-01', '', '2026-1-1']) {
      expect(isPlausibleStartDate(v)).toBe(false);
    }
    expect(isPlausibleStartDate(`${thisYear + 5}-01-01`)).toBe(false);
  });
});
