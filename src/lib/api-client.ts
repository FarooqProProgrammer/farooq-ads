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
  const res = await fetch(url, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    // The httpOnly session cookie is sent automatically; a 401 means the session ended.
    // Auth endpoints answer 401 for bad credentials; only an ended session elsewhere sends the user back.
    if (res.status === 401 && typeof window !== 'undefined' && !url.startsWith('/api/v1/auth/')) {
      await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined);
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
  delete: <T>(url: string) => request<T>('DELETE', url),
};

export default apiClient;
