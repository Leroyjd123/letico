import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SettingsPageClient } from '../app/settings/SettingsPageClient';

const api = {
  listPlans: jest.fn(),
  getMe: jest.fn(),
  updateUser: jest.fn(),
  resetProgress: jest.fn(),
  exportProgress: jest.fn(),
};
jest.mock('../lib/api', () => ({
  listPlans: (...a: unknown[]) => api.listPlans(...a),
  getMe: (...a: unknown[]) => api.getMe(...a),
  updateUser: (...a: unknown[]) => api.updateUser(...a),
  resetProgress: (...a: unknown[]) => api.resetProgress(...a),
  exportProgress: (...a: unknown[]) => api.exportProgress(...a),
}));

let auth: { type: 'guest'; guestToken: string } | { type: 'bearer'; token: string } = { type: 'guest', guestToken: 'g' };
jest.mock('../components/providers/AuthProvider', () => ({
  useAuthContext: () => ({ auth, userKey: 'k', isProvisioning: false }),
}));

jest.mock('../lib/supabase', () => ({
  getBrowserSupabaseClient: () => ({
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { email: 'reader@example.com' } } } }) },
  }),
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SettingsPageClient />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  auth = { type: 'guest', guestToken: 'g' };
  api.listPlans.mockResolvedValue([{ id: 'p1', name: '1 year plan', totalDays: 365, isDefault: true }]);
  api.getMe.mockResolvedValue({ id: 'u', planId: 'p1', planStartDate: '2026-01-01' });
  api.resetProgress.mockResolvedValue({ archivedCount: 4741 });
});

describe('SettingsPageClient', () => {
  it('uses real section headings', async () => {
    renderPage();
    expect(
      (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent),
    ).toEqual(['account', 'reading', 'appearance', 'your data']);
  });

  it('offers a guest a sign-in link', async () => {
    renderPage();
    expect(await screen.findByText('reading as a guest')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'sign in' })).toHaveAttribute('href', '/login');
  });

  it('shows who is signed in', async () => {
    auth = { type: 'bearer', token: 't' };
    renderPage();
    expect(await screen.findByText('signed in as reader@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'sign out' })).toBeInTheDocument();
  });

  it('shows the one plan as a fact, not a choice', async () => {
    renderPage();
    expect(await screen.findByText('1 year plan · 365 days')).toBeInTheDocument();
    expect(screen.queryByRole('button', { pressed: true, name: /1 year plan/ })).not.toBeInTheDocument();
  });

  it('says what starting over clears, asks first, and can be called off', async () => {
    renderPage();
    expect(await screen.findByText(/clears every verse you've marked read, on every device/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'clear reading' }));
    expect(screen.getByText("clear all your reading? this can't be undone.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'keep my reading' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'keep my reading' }));
    expect(api.resetProgress).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'clear reading' }));
    await userEvent.click(screen.getByRole('button', { name: 'clear my reading' }));
    expect(api.resetProgress).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('cleared 4,741 verses')).toBeInTheDocument();
  });

  it('calls the export a download', async () => {
    renderPage();
    expect(await screen.findByRole('button', { name: 'download' })).toBeInTheDocument();
    expect(screen.queryByText(/json|archived/)).not.toBeInTheDocument();
  });
});
