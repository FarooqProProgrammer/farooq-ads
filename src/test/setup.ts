import { vi } from 'vitest';

interface FakeClerkUser {
  id: string;
  primaryEmailAddressId: string;
  emailAddresses: { id: string; emailAddress: string }[];
  publicMetadata: Record<string, unknown>;
}
const g = globalThis as unknown as { __clerkUserId: string | null; __clerkUsers: Map<string, FakeClerkUser> };
g.__clerkUserId = null;
g.__clerkUsers = new Map();

// Clerk is mocked for server tests: `call()` sets the current user id, the directory holds known users.
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: g.__clerkUserId }),
  clerkClient: async () => ({
    users: {
      getUser: async (id: string) => {
        const u = g.__clerkUsers.get(id);
        if (!u) throw new Error(`clerk user ${id} not found`);
        return u;
      },
    },
  }),
  clerkMiddleware: (handler: unknown) => handler,
  createRouteMatcher: () => () => false,
}));

// Backend tests run against an in-memory Postgres (pglite) with the AI client in mock mode.
process.env.DB_DRIVER = 'pglite';
process.env.AI_MOCK_MODE = 'true';
process.env.SETTINGS_ENCRYPTION_KEY = 'test-secret';

if (typeof window !== 'undefined') {
  await import('@testing-library/jest-dom/vitest');
  const { cleanup } = await import('@testing-library/react');
  const { afterEach } = await import('vitest');
  afterEach(() => cleanup());
  // Radix (shadcn Select/Sheet) needs pointer-capture and scrollIntoView, which jsdom lacks.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  // recharts' ResponsiveContainer needs ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
