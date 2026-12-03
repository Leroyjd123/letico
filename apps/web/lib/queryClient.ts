import { QueryClient } from '@tanstack/react-query';
import { isTransient } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30 seconds
      // Retry only what can succeed later: a 404 (e.g. a day outside the
      // plan) fails the same way every time and should show its message now.
      retry: (failureCount, error) => failureCount < 2 && isTransient(error),
    },
  },
});
