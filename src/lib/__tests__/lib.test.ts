// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, { ApiError, TOKEN_KEY } from '@/lib/api-client';
import { cn, formatCurrency, formatNumber, formatPercentage } from '@/lib/utils';

describe('utils', () => {
  it('merges class names', () => {
    expect(cn('p-2', false && 'hidden', 'p-4')).toBe('p-4');
  });
  it('formats values', () => {
    expect(formatCurrency(1500)).toMatch(/1\.500/);
    expect(formatNumber(1234567)).toBe('1.234.567');
    expect(formatPercentage(5.678)).toBe('5.7%');
  });
});

describe('apiClient', () => {
  const fetchMock = vi.fn();
  const reply = (status: number, body: unknown, statusText = '') =>
    fetchMock.mockResolvedValueOnce({ ok: status < 400, status, statusText, text: async () => (body === null ? '' : JSON.stringify(body)) });

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    window.localStorage.clear();
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('sends JSON and the bearer token and parses the response', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'tok');
    reply(200, { ok: true });
    expect(await apiClient.post('/api/x', { a: 1 })).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/x');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok', 'Content-Type': 'application/json' });
    expect(init.body).toBe('{"a":1}');
  });

  it('supports GET without a body, PUT, and empty responses', async () => {
    reply(204, null);
    expect(await apiClient.get('/api/y')).toBeNull();
    expect(fetchMock.mock.calls[0][1].headers).toEqual({});
    reply(200, { done: 1 });
    await apiClient.put('/api/y');
    expect(fetchMock.mock.calls[1][1].body).toBe('{}');
  });

  it('throws ApiError with the server detail (string or validation list)', async () => {
    reply(404, { detail: 'Nope' });
    await expect(apiClient.get('/api/z')).rejects.toMatchObject({ status: 404, message: 'Nope' });
    reply(422, { detail: [{ msg: 'bad field' }] });
    await expect(apiClient.get('/api/z')).rejects.toThrow('bad field');
    reply(500, {}, 'Server Error');
    await expect(apiClient.get('/api/z')).rejects.toThrow('Server Error');
    reply(500, {});
    await expect(apiClient.get('/api/z')).rejects.toBeInstanceOf(ApiError);
  });

  it('clears the token on 401 for authenticated calls', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'expired');
    const hrefSet = vi.fn();
    const original = window.location;
    Object.defineProperty(window, 'location', { configurable: true, value: { set href(v: string) { hrefSet(v); } } });
    reply(401, { detail: 'Invalid or expired token' });
    await expect(apiClient.get('/api/me')).rejects.toMatchObject({ status: 401 });
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(hrefSet).toHaveBeenCalledWith('/login');
    Object.defineProperty(window, 'location', { configurable: true, value: original });
  });

  it('does not redirect for unauthenticated 401s (e.g. a failed login)', async () => {
    reply(401, { detail: 'Invalid credentials' });
    await expect(apiClient.post('/api/v1/auth/login', {})).rejects.toThrow('Invalid credentials');
  });
});
