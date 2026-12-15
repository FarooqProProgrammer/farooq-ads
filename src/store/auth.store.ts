import { create } from 'zustand';
import apiClient, { TOKEN_KEY } from '@/lib/api-client';
import type { AuthUser, LoginResponse } from '@/lib/types';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  /** False until the stored token has been checked on the client (avoids SSR/hydration flicker). */
  hydrated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const signedOut = { user: null, token: null, isAuthenticated: false } as const;

export const useAuthStore = create<AuthState>((set) => ({
  ...signedOut,
  hydrated: false,

  login: async (email, password) => {
    const { access_token, user } = await apiClient.post<LoginResponse>('/api/v1/auth/login', { email, password });
    window.localStorage.setItem(TOKEN_KEY, access_token);
    set({
      token: access_token,
      user: { userId: user.id, email: user.email, role: user.role },
      isAuthenticated: true,
      hydrated: true,
    });
  },

  logout: () => {
    window.localStorage.removeItem(TOKEN_KEY);
    set({ ...signedOut, hydrated: true });
  },

  checkAuth: async () => {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (!token) {
      set({ ...signedOut, hydrated: true });
      return;
    }
    try {
      const user = await apiClient.get<AuthUser>('/api/v1/auth/me');
      set({ user, token, isAuthenticated: true, hydrated: true });
    } catch {
      window.localStorage.removeItem(TOKEN_KEY);
      set({ ...signedOut, hydrated: true });
    }
  },
}));
