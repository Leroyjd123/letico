import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { JourneyPageClient } from '../app/journey/JourneyPageClient';
import { localDateString } from '../lib/dates';

const api = {
  getProgressSummary: jest.fn(),
  getDailyCounts: jest.fn(),
};
jest.mock('../lib/api', () => ({
  getProgressSummary: (...a: unknown[]) => api.getProgressSummary(...a),
  getDailyCounts: (...a: unknown[]) => api.getDailyCounts(...a),
}));

jest.mock('../components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ auth: { type: 'guest', guestToken: 'g' }, userKey: 'g:g' }),
}));

function lastWeek(counts: number[]) {
  return counts.map((count, i) => ({
    date: localDateString(new Date(Date.now() - (counts.length - 1 - i) * 864e5)),
    count,
  }));
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <JourneyPageClient />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  api.getProgressSummary.mockResolvedValue({
    totalVersesRead: 4741,
    completionPct: 15.2,
    streakDays: 5,
    aheadBehindDays: -11,
  });
  api.getDailyCounts.mockResolvedValue(lastWeek([45, 0, 82, 110, 67, 0, 93]));
});

describe('JourneyPageClient', () => {
  it('leads with where the reader stands, then the figures, value first', async () => {
    renderPage();
    const status = await screen.findByRole('heading', { level: 2, name: 'currently 11 days behind your reading intention' });
    const panel = status.closest('section')!;
    expect(within(panel).getByText('15%')).toBeInTheDocument();
    expect(within(panel).getByText('4,741')).toBeInTheDocument();
    expect(within(panel).getByText('days in a row')).toBeInTheDocument();
    // no figure is a heading
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'your journey',
      'currently 11 days behind your reading intention',
      'last 7 days',
    ]);
  });

  it('falls back to plan progress when there is no start date', async () => {
    api.getProgressSummary.mockResolvedValue({ totalVersesRead: 10, completionPct: 3.4, streakDays: 1, aheadBehindDays: null });
    renderPage();
    expect(await screen.findByRole('heading', { level: 2, name: '3% of your plan read so far' })).toBeInTheDocument();
    expect(screen.getByText('day in a row')).toBeInTheDocument();
  });

  it('sums the week and gives every day its count', async () => {
    renderPage();
    expect(await screen.findByText('397 verses on 5 of the last 7 days')).toBeInTheDocument();
    const week = screen.getByRole('group', { name: 'verses read each day' });
    const days = within(week).getAllByRole('button');
    expect(days).toHaveLength(7);
    expect(days[6]).toHaveAccessibleName('today: 93 verses');
  });

  it('labels the best day, and any day that is tapped', async () => {
    renderPage();
    const week = await screen.findByRole('group', { name: 'verses read each day' });
    const label = (n: string) => within(week).getByText(n);
    expect(label('110')).toBeVisible();
    expect(label('45')).not.toBeVisible();

    await userEvent.click(within(week).getAllByRole('button')[0]!);
    expect(label('45')).toBeVisible();
    expect(label('110')).not.toBeVisible();
  });
});
