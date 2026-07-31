'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import type { AuthenticatedUser, LoginInput, StudentRegisterInput, TeacherRegisterInput } from '@eduquest/shared';

import { ApiError, loginRequest, logoutRequest, registerStudentRequest, registerTeacherRequest } from '../lib/api-client';

export interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (input: LoginInput) => Promise<AuthenticatedUser>;
  registerStudent: (input: StudentRegisterInput) => Promise<AuthenticatedUser>;
  registerTeacher: (input: TeacherRegisterInput) => Promise<AuthenticatedUser>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthActionResult {
  user: AuthenticatedUser;
  accessToken: string;
}

/**
 * The actual auth state machine. Called exactly once, from `providers.tsx`,
 * and passed as `AuthContext`'s value — kept in this plain `.ts` file
 * (rather than in `providers.tsx` itself) so the state logic has no JSX and
 * stays independently testable.
 *
 * KNOWN SCOPE LIMIT (tracked in PROJECT_STATE.md): `user` starts `null` on
 * every fresh page load and is only populated by an explicit `login`/
 * `registerStudent`/`registerTeacher` call in this session. Restoring a
 * logged-in person's full profile after a hard page reload (using the
 * httpOnly refresh cookie) requires a `GET /users/me` endpoint, which does
 * not exist yet — that is the next file this feature needs.
 */
export function useAuthState(): AuthContextValue {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAuthAction = useCallback(
    async (action: () => Promise<AuthActionResult>): Promise<AuthenticatedUser> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await action();
        setUser(result.user);
        return result.user;
      } catch (caughtError) {
        const message =
          caughtError instanceof ApiError
            ? caughtError.message
            : 'Something went wrong. Please try again.';
        setError(message);
        throw caughtError;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const login = useCallback(
    (input: LoginInput) => runAuthAction(() => loginRequest(input)),
    [runAuthAction],
  );

  const registerStudent = useCallback(
    (input: StudentRegisterInput) => runAuthAction(() => registerStudentRequest(input)),
    [runAuthAction],
  );

  const registerTeacher = useCallback(
    (input: TeacherRegisterInput) => runAuthAction(() => registerTeacherRequest(input)),
    [runAuthAction],
  );

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      error,
      login,
      registerStudent,
      registerTeacher,
      logout,
      clearError,
    }),
    [user, isLoading, error, login, registerStudent, registerTeacher, logout, clearError],
  );
}

/**
 * The hook every component actually calls. Throws immediately and clearly
 * if rendered outside the `<Providers>` tree instead of silently returning
 * `undefined` fields that would fail later in a confusing way.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within the app's <Providers> tree.");
  }
  return context;
}
