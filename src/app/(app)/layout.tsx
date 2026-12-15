import { Layout } from '@/components/layout/Layout';

/** Shell for all authenticated pages. Access is enforced by the Clerk proxy (`src/proxy.ts`). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>;
}
