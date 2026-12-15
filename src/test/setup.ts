export {};

// Backend tests run against an in-memory Postgres (pglite) with the AI client in mock mode.
process.env.DB_DRIVER = 'pglite';
process.env.AI_MOCK_MODE = 'true';
process.env.JWT_SECRET = 'test-secret';

if (typeof window !== 'undefined') {
  await import('@testing-library/jest-dom/vitest');
  const { cleanup } = await import('@testing-library/react');
  const { afterEach } = await import('vitest');
  afterEach(() => cleanup());
  // recharts' ResponsiveContainer needs ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
