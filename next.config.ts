import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  // pglite is only used by the test-suite; keep it out of the server bundle.
  serverExternalPackages: ['postgres', '@electric-sql/pglite', 'bcryptjs'],
};

export default nextConfig;
