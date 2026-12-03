import { renderHook, act, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../lib/api';
import { getGuestToken, setGuestToken, clearGuestToken } from '../lib/authStorage';

// Storage blocked / no Supabase: the app runs as a guest.
jest.mock('../lib/supabase', () => ({ getBrowserSupabaseClient: () => null }));

const mockCreateGuest = jest.fn();
jest.mock('../lib/api', () => ({
  ...jest.requireActual('../lib/api'),
  createGuest: () => mockCreateGuest(),
}));

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...renderHook(() => useAuth(), { wrapper }) };
}

beforeEach(() => {
  clearGuestToken();
  mockCreateGuest.mockReset().mockResolvedValue({ guestToken: 'fresh' });
});

describe('useAuth', () => {
  it('uses the stored guest without provisioning a new one', async () => {
    setGuestToken('stored');
    const { result } = setup();
    await waitFor(() => expect(result.current.auth).toEqual({ type: 'guest', guestToken: 'stored' }));
    expect(mockCreateGuest).not.toHaveBeenCalled();
  });

  it('starts a fresh guest when the API no longer knows the stored one', async () => {
    setGuestToken('archived');
    const { result, client } = setup();
    await waitFor(() => expect(result.current.auth?.type).toBe('guest'));

    await act(async () => {
      await client
        .fetchQuery({ queryKey: ['me', 'g:archived'], queryFn: () => Promise.reject(new ApiError('UNAUTHORIZED', 401, 'x')) })
        .catch(() => undefined);
    });

    await waitFor(() => expect(result.current.auth).toEqual({ type: 'guest', guestToken: 'fresh' }));
    expect(getGuestToken()).toBe('fresh');
  });

  it('keeps the guest on other errors', async () => {
    setGuestToken('stored');
    const { result, client } = setup();
    await waitFor(() => expect(result.current.auth?.type).toBe('guest'));
    await act(async () => {
      await client
        .fetchQuery({ queryKey: ['x'], queryFn: () => Promise.reject(new ApiError('DOWN', 503, 'x')) })
        .catch(() => undefined);
    });
    expect(result.current.auth).toEqual({ type: 'guest', guestToken: 'stored' });
    expect(mockCreateGuest).not.toHaveBeenCalled();
  });
});
