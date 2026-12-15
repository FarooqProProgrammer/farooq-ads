import { cn } from '@/lib/utils';

/** Three rising bars and a signal dot: a ROAS ledger in miniature. */
export function Logo({ className, withWordmark = true }: { className?: string; withWordmark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 28 28" className="h-7 w-7" role="img" aria-label="OmniAds">
        <rect width="28" height="28" rx="6" className="fill-primary" />
        <rect x="6" y="14" width="3.5" height="8" rx="1" fill="#fffdf9" />
        <rect x="12.25" y="10" width="3.5" height="12" rx="1" fill="#fffdf9" />
        <rect x="18.5" y="6" width="3.5" height="16" rx="1" fill="#fffdf9" />
        <circle cx="20.25" cy="4.5" r="2" className="fill-signal" />
      </svg>
      {withWordmark && <span className="display text-xl font-semibold tracking-tight">OmniAds</span>}
    </span>
  );
}
