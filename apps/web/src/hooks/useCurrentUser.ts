'use client';

import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { AuthenticatedUser } from '@eduquest/shared';

import { ApiError, ensureAccessToken, getCurrentUserRequest } from '../lib/api-client';

const CURRENT_USER_QUERY_KEY = ['currentUser'] as const;

/**
 * The canonical "who is logged in right now" query. Unlike `useAuth()`
 * (whose `user` field is only populated by an explicit login/register call
 * made *in this session*), this hook also works correctly after a hard page
 * reload: it first calls `ensureAccessToken()` — which silently exchanges
 * the httpOnly refresh cookie for a fresh access token if none is held in
 * memory — and only then fetches `GET /users/me`. This is what finally
 * closes the session-restore gap documented since `useAuth.ts` was built.
 */
export function useCurrentUser(): UseQueryResult<AuthenticatedUser, ApiError> {
  const [hasCheckedSession, setHasCheckedSession] = useState(false);

  useEffect(() => {
    let isMounted = true;

    void ensureAccessToken().finally(() => {
      if (isMounted) {
        setHasCheckedSession(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return useQuery<AuthenticatedUser, ApiError>({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: getCurrentUserRequest,
    enabled: hasCheckedSession,
    retry: false,
  });
}

export const currentUserQueryKey = CURRENT_USER_QUERY_KEY;
