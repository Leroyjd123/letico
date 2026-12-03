import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PlanDaySummary } from '@lectio/types';
import { PlanPageClient } from '../app/plan/PlanPageClient';

const api = {
  getMe: jest.fn(),
  listPlans: jest.fn(),
  getPlanDaysSummary: jest.fn(),
};
jest.mock('../lib/api', () => ({
  getMe: (...a: unknown[]) => api.getMe(...a),
  listPlans: (...a: unknown[]) => api.listPlans(...a),
  getPlanDaysSummary: (...a: unknown[]) => api.getPlanDaysSummary(...a),
}));

jest.mock('../components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ auth: { type: 'guest', guestToken: 'g' }, userKey: 'g:g' }),
}));

const TODAY = 10;
// Days 1–14: day 3 not read, day 4 half read, today (10) started, the rest of the past read.
function summary(): PlanDaySummary[] {
  return Array.from({ length: 14 }, (_, i) => {
    const n = i + 1;
    const pct = n === 3 ? 0 : n === 4 ? 50 : n === TODAY ? 20 : n < TODAY ? 100 : 0;
    return { dayNumber: n, label: `genesis ${n}`, completionPct: pct, isToday: n === TODAY, offsetFromToday: n - TODAY };
  });
}

const scrollIntoView = jest.fn();
beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

beforeEach(() => {
  scrollIntoView.mockClear();
  api.getMe.mockResolvedValue({ planId: 'plan-1', planStartDate: '2026-01-01' });
  api.listPlans.mockResolvedValue([{ id: 'plan-1', name: '1 year plan', totalDays: 365, isDefault: true }]);
  api.getPlanDaysSummary.mockResolvedValue(summary());
});

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PlanPageClient />
    </QueryClientProvider>,
  );
}

describe('PlanPageClient', () => {
  it('groups the days into weeks with how many are read', async () => {
    renderPage();
    const week1 = await screen.findByRole('region', { name: /^week 1/ });
    expect(within(week1).getByRole('heading', { level: 2 })).toHaveTextContent('week 15 of 7 read · days 1–7');
    expect(within(week1).getAllByRole('link')).toHaveLength(7);
    expect(screen.getByRole('region', { name: /^week 2/ })).toHaveTextContent('2 of 7 read');
  });

  it('says plainly which earlier days are not read yet, and never "missed"', async () => {
    renderPage();
    expect(await screen.findByRole('link', { name: 'day 3, genesis 3, not read yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'day 4, genesis 4, 50% read' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'day 12, genesis 12, not started' })).toBeInTheDocument();
    expect(screen.queryByText(/missed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^d\d+$/)).not.toBeInTheDocument();
  });

  it('marks today and jumps back to it from the header', async () => {
    renderPage();
    const today = await screen.findByRole('link', { name: 'day 10, genesis 10, today, 20% read' });
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(today).toHaveAttribute('href', '/read');
    scrollIntoView.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'today' }));
    expect(scrollIntoView).toHaveBeenCalled();
    expect(today).toHaveFocus();
  });
});
