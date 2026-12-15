import { Skeleton } from '@/components/ui/skeleton';

/** Skeleton that mirrors the typical page: header, KPI row, content blocks. */
export function PageLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-8">
      <span className="sr-only">{label}</span>
      <div className="space-y-3 border-b pb-5">
        <Skeleton className="shimmer h-3 w-20" />
        <Skeleton className="shimmer h-8 w-64" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="shimmer h-28" />
        ))}
      </div>
      <Skeleton className="shimmer h-72" />
    </div>
  );
}
