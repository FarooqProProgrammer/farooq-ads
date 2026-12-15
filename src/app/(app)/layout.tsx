import { Layout } from '@/components/layout/Layout';

/** Shell for all authenticated pages. The proxy redirects visitors without a session cookie to /login. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>;
}
