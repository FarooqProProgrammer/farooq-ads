export function PageLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex h-full items-center justify-center p-8 text-lg" role="status">
      {label}
    </div>
  );
}
