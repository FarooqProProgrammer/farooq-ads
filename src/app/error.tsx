'use client';

import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/button';

/** Crash screen. The error itself is not shown: it can carry internal detail. */
export default function ErrorScreen({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div className="space-y-2">
        <h1 className="display text-3xl font-semibold">Something went wrong</h1>
        <p className="max-w-[44ch] text-sm text-muted-foreground">This screen failed to load. Your data is unchanged.</p>
      </div>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
