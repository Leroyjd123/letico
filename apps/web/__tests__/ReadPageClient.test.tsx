import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PlanDayView } from '@lectio/types';
import { ReadPageClient } from '../app/read/ReadPageClient';

// ── Network + platform mocks (everything else is real) ──────────────────────
const api = {
  getMe: jest.fn(),
  getPlanToday: jest.fn(),
  getPlanDay: jest.fn(),
  updateUser: jest.fn(),
};
jest.mock('../lib/api', () => ({
  ApiError: jest.requireActual('../lib/api').ApiError,
  getMe: (...a: unknown[]) => api.getMe(...a),
  getPlanToday: (...a: unknown[]) => api.getPlanToday(...a),
  getPlanDay: (...a: unknown[]) => api.getPlanDay(...a),
  updateUser: (...a: unknown[]) => api.updateUser(...a),
}));

// Changes still waiting to sync (re-applied over every fetched day).
let pending: Array<{ id: number; op: 'mark' | 'unmark'; verseIds: number[]; queuedAt: string; owner: string | null }> = [];
jest.mock('../lib/offlineQueue', () => ({
  getPendingReads: () => Promise.resolve(pending),
  belongsTo: jest.requireActual('../lib/offlineQueue').belongsTo,
}));

const record = jest.fn().mockResolvedValue(undefined);
const flush = jest.fn().mockResolvedValue(undefined);
let syncFailing = false;
const auth = { type: 'guest' as const, guestToken: 'guest-1' };
jest.mock('../components/providers/AuthProvider', () => ({
  useAuthContext: () => ({
    auth,
    userKey: 'g:guest-1',
    isProvisioning: false,
    provisionFailed: false,
    retryProvision: jest.fn(),
  }),
  useSync: () => ({ hasPermanentFailure: syncFailing, isPersistent: true, record, flush }),
}));

let search = new URLSearchParams();
const push = jest.fn();
jest.mock('next/navigation', () => ({ useSearchParams: () => search, useRouter: () => ({ push }) }));

// ── Fixture: a day that crosses a book boundary ─────────────────────────────
function crossBookDay(overrides: Partial<PlanDayView> = {}): PlanDayView {
  return {
    planId: 'plan-1',
    dayNumber: 52,
    totalDays: 365,
    label: 'deuteronomy 34 – matthew 1',
    book: 'DEU',
    chapter: 34,
    startVerse: 1,
    endVerse: 3,
    startVerseId: 100,
    endVerseId: 105,
    totalVerses: 6,
    versesRead: 3,
    isToday: true,
    offsetFromToday: 0,
    chapters: [
      { chapterId: 34, chapterNumber: 34, book: 'DEU', bookName: 'Deuteronomy',
        verseIds: [100, 101, 102], verseNumbers: [1, 2, 3], readVerseIds: [100, 101, 102] },
      { chapterId: 900, chapterNumber: 1, book: 'MAT', bookName: 'Matthew',
        verseIds: [103, 104, 105], verseNumbers: [1, 2, 3], readVerseIds: [] },
    ],
    ...overrides,
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ReadPageClient />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  search = new URLSearchParams();
  pending = [];
  syncFailing = false;
  api.getMe.mockResolvedValue({ id: 'u', planId: 'plan-1', planStartDate: '2026-01-01' });
  api.getPlanToday.mockResolvedValue(crossBookDay());
  api.getPlanDay.mockResolvedValue(crossBookDay({ dayNumber: 10, isToday: false, offsetFromToday: -42 }));
});

describe('ReadPageClient', () => {
  it('shows every chapter of the day, including the second book', async () => {
    renderPage();
    expect(await screen.findByRole('group', { name: /deuteronomy chapters/i })).toBeInTheDocument();
    const matthew = screen.getByRole('group', { name: /matthew chapters/i });
    expect(within(matthew).getByRole('button', { name: /matthew 1, unread/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /deuteronomy 34, read/i })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '50% of this day read' })).toBeInTheDocument();
  });

  it('marks a chapter read instantly (optimistic) and queues only its unread verses', async () => {
    renderPage();
    const tile = await screen.findByRole('button', { name: /matthew 1, unread/i });
    await userEvent.click(tile);
    expect(await screen.findByRole('button', { name: /matthew 1, read/i })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '100% of this day read' })).toBeInTheDocument();
    await waitFor(() => expect(record).toHaveBeenCalledWith('mark', [103, 104, 105]));
  });

  it('works from the keyboard (Enter on a tile)', async () => {
    renderPage();
    const tile = await screen.findByRole('button', { name: /matthew 1, unread/i });
    tile.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(record).toHaveBeenCalledWith('mark', [103, 104, 105]));
  });

  it('tapping a read chapter undoes it', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /deuteronomy 34, read/i }));
    await waitFor(() => expect(record).toHaveBeenCalledWith('unmark', [100, 101, 102]));
    expect(await screen.findByRole('button', { name: /deuteronomy 34, unread/i })).toBeInTheDocument();
  });

  it('"mark day complete" marks only this day\'s unread verses', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /mark day 52 complete/i }));
    await waitFor(() => expect(record).toHaveBeenCalledWith('mark', [103, 104, 105]));
  });

  it('opens jw.org at the first unfinished chapter', async () => {
    renderPage();
    const link = await screen.findByRole('link', { name: /read matthew 1 on jw.org/i });
    expect(link).toHaveAttribute('href', expect.stringContaining('bible=40001&'));
  });

  it('opens jw.org at the first unread verse of a started chapter', async () => {
    pending = [{ id: 1, op: 'mark', verseIds: [103], queuedAt: '2026-01-01T00:00:00Z', owner: null }];
    renderPage();
    const link = await screen.findByRole('link', { name: /continue at matthew 1:2 on jw.org/i });
    expect(link).toHaveAttribute('href', expect.stringContaining('bible=40001002'));
  });

  it('has one jw.org action and no floating continue pill', async () => {
    renderPage();
    await screen.findByRole('link', { name: /on jw.org/i });
    expect(screen.getAllByRole('link', { name: /jw.org/i })).toHaveLength(1);
  });

  it('makes the passage the page heading, with chapters and books under it', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'deuteronomy 34 – matthew 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'chapters' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'matthew' })).toBeInTheDocument();
    expect(screen.queryByText(/sanctuary/i)).not.toBeInTheDocument();
  });

  it('"choose verses" opens the picker where reading stopped, and marks the chosen verses', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'choose verses' }));
    const dialog = await screen.findByRole('dialog', { name: 'matthew 1' });
    expect(within(dialog).getByRole('button', { name: /previous chapter, deuteronomy 34/i })).toBeEnabled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'verse 1' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'verse 2' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'mark 2 verses read' }));
    await waitFor(() => expect(record).toHaveBeenCalledWith('mark', [103, 104]));
    expect(await screen.findByRole('button', { name: /matthew 1, 2 of 3 verses read/i })).toBeInTheDocument();
  });

  it('says how much reading is waiting to sync and can retry now', async () => {
    syncFailing = true;
    pending = [{ id: 1, op: 'mark', verseIds: [103, 104], queuedAt: '2026-01-01T00:00:00Z', owner: 'g:guest-1' }];
    renderPage();
    expect(await screen.findByText('2 verses waiting to sync')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'retry now' }));
    expect(flush).toHaveBeenCalled();
  });

  it('honours ?day=N from the plan list', async () => {
    search = new URLSearchParams('day=10');
    renderPage();
    expect(await screen.findByText(/day 10 of 365/i)).toBeInTheDocument();
    expect(api.getPlanDay).toHaveBeenCalledWith('plan-1', 10, auth);
    expect(api.getPlanToday).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: /back to today/i })).toHaveAttribute('href', '/read');
  });

  it('asks for a start date and can start today', async () => {
    api.getMe.mockResolvedValue({ id: 'u', planId: 'plan-1', planStartDate: null });
    api.updateUser.mockResolvedValue({ planId: 'plan-1', planStartDate: '2026-11-10' });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: /start today/i }));
    await waitFor(() =>
      expect(api.updateUser).toHaveBeenCalledWith(
        { planStartDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) },
        auth,
      ),
    );
  });

  it('does not ask for a start date once one is set', async () => {
    renderPage();
    await screen.findByText(/day 52 of 365/i);
    expect(screen.queryByRole('button', { name: /start today/i })).not.toBeInTheDocument();
  });

  it('keeps showing changes that have not synced yet after a refetch or reload', async () => {
    pending = [
      { id: 1, op: 'mark', verseIds: [103, 104, 105], queuedAt: '2026-01-01T00:00:00Z', owner: 'g:guest-1' },
      { id: 2, op: 'unmark', verseIds: [100, 101, 102], queuedAt: '2026-01-01T00:00:01Z', owner: 'g:guest-1' },
      // another account's change must not leak onto this screen
      { id: 3, op: 'mark', verseIds: [100], queuedAt: '2026-01-01T00:00:02Z', owner: 'u:someone-else' },
    ];
    renderPage();
    expect(await screen.findByRole('button', { name: /matthew 1, read/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /deuteronomy 34, unread/i })).toBeInTheDocument();
  });

  it('shows a retry instead of spinning forever when the day fails to load', async () => {
    api.getPlanToday.mockRejectedValue(new Error('down'));
    renderPage();
    expect(await screen.findByText(/this reading couldn.t load/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('explains a day outside the plan instead of offering a retry that cannot work', async () => {
    const { ApiError } = jest.requireActual('../lib/api');
    search = new URLSearchParams('day=999');
    api.getPlanDay.mockRejectedValue(new ApiError('PLAN_DAY_NOT_FOUND', 404, 'no such day'));
    renderPage();
    expect(await screen.findByText(/day 999 isn.t part of your plan/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to today/i })).toHaveAttribute('href', '/read');
    expect(screen.queryByRole('button', { name: /try again/i })).not.toBeInTheDocument();
  });

  it('shows a retry when the profile fails to load for a chosen day', async () => {
    search = new URLSearchParams('day=10');
    api.getMe.mockRejectedValue(new Error('down'));
    renderPage();
    expect(await screen.findByText(/this reading couldn.t load/i)).toBeInTheDocument();
  });
});
