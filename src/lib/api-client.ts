export const TOKEN_KEY = 'token';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function errorMessage(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  return fallback;
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const token = typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY);
  const res = await fetch(url, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    // An expired/invalid session on an authenticated call sends the user back to the login screen.
    if (res.status === 401 && token && typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_KEY);
      // Full reload on purpose: it also resets all in-memory client state.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = '/login';
    }
    throw new ApiError(res.status, errorMessage(data, res.statusText || 'Request failed'));
  }
  return data as T;
}

/** Same-origin client for the Next.js API (`/api/v1/*`). */
export const apiClient = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
};

export default apiClient;
