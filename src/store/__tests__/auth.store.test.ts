// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_KEY } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/api-client', () => ({ default: { get, post }, TOKEN_KEY: 'token' }));

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  window.localStorage.clear();
  useAuthStore.setState({ user: null, token: null, isAuthenticated: false, hydrated: false });
});

describe('auth store', () => {
  it('logs in and stores the token', async () => {
    post.mockResolvedValue({ access_token: 'jwt', user: { id: 'u1', email: 'a@b.co', role: 'USER' } });
    await useAuthStore.getState().login('a@b.co', 'pw');
    const s = useAuthStore.getState();
    expect(s).toMatchObject({ token: 'jwt', isAuthenticated: true, hydrated: true, user: { userId: 'u1', email: 'a@b.co', role: 'USER' } });
    expect(window.localStorage.getItem(TOKEN_KEY)).toBe('jwt');
  });

  it('propagates login failures without changing state', async () => {
    post.mockRejectedValue(new Error('Invalid credentials'));
    await expect(useAuthStore.getState().login('a@b.co', 'bad')).rejects.toThrow('Invalid');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('logs out', () => {
    window.localStorage.setItem(TOKEN_KEY, 'jwt');
    useAuthStore.setState({ token: 'jwt', isAuthenticated: true });
    useAuthStore.getState().logout();
    expect(useAuthStore.getState()).toMatchObject({ token: null, isAuthenticated: false, hydrated: true });
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('checkAuth: no token -> signed out; valid token -> user; rejected token -> cleared', async () => {
    await useAuthStore.getState().checkAuth();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, hydrated: true });
    expect(get).not.toHaveBeenCalled();

    window.localStorage.setItem(TOKEN_KEY, 'jwt');
    get.mockResolvedValueOnce({ userId: 'u1', email: 'a@b.co', role: 'ADMIN' });
    await useAuthStore.getState().checkAuth();
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: true, user: { role: 'ADMIN' } });

    get.mockRejectedValueOnce(new Error('401'));
    await useAuthStore.getState().checkAuth();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
