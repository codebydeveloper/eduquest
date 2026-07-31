'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { createQueryClient } from '../lib/query-client';
import { AuthContext } from '../hooks/useAuth';
import {
  ensureAccessToken,
  getCurrentUserRequest,
  loginRequest,
  logoutRequest,
  registerStudentRequest,
  registerTeacherRequest,
  setAccessToken,
} from '../lib/api-client';
import type { AuthenticatedUser, LoginInput, StudentRegisterInput, TeacherRegisterInput } from '@eduquest/shared';

function useAuthState() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const hasToken = await ensureAccessToken();
      if (!hasToken) {
        if (!cancelled) setIsLoading(false);
        return;
      }

      try {
        const currentUser = await getCurrentUserRequest();
        if (!cancelled) setUser(currentUser);
      } catch {
        setAccessToken(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const result = await loginRequest(input);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // ignore
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const registerStudent = useCallback(async (input: StudentRegisterInput) => {
    const result = await registerStudentRequest(input);
    setUser(result.user);
    return result.user;
  }, []);

  const registerTeacher = useCallback(async (input: TeacherRegisterInput) => {
    const result = await registerTeacherRequest(input);
    setUser(result.user);
    return result.user;
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    registerStudent,
    registerTeacher,
  };
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = createQueryClient();
  const auth = useAuthState();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
    </QueryClientProvider>
  );
}