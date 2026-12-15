'use client';

import { useEffect, useState } from 'react';
import apiClient from '@/lib/api-client';
import type { AuthUser } from '@/lib/types';

/** The signed-in user from the session cookie (null while loading or when signed out). */
export function useCurrentUser(): AuthUser | null {
  const [user, setUser] = useState<AuthUser | null>(null);
  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<AuthUser>('/api/v1/auth/me')
      .then((u) => !cancelled && setUser(u))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  return user;
}
