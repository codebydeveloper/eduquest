import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './api-client';

/**
 * Status codes where retrying is never useful — the request was rejected
 * for a reason that won't change on a second attempt (bad credentials,
 * missing record, validation failure, conflict). Everything else (network
 * blips, 5xx) is worth a couple of retries.
 */
const NON_RETRYABLE_STATUS_CODES = new Set([401, 403, 404, 409, 422]);

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && NON_RETRYABLE_STATUS_CODES.has(error.status)) {
            return false;
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}
