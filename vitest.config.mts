import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: {
    globals: true,
    environment: 'node',
    // Component tests opt into jsdom with a `// @vitest-environment jsdom` pragma.
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // pglite applies every Drizzle migration on first getDb(); coverage + parallel files need headroom.
    testTimeout: 20_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', 'src/**/*.test.{ts,tsx}', 'src/app/**/layout.tsx', 'src/components/ui/**'],
      thresholds: { statements: 80, branches: 75, functions: 80, lines: 80 },
    },
  },
});
