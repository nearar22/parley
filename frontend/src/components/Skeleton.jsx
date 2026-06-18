export function Skeleton({ className = '' }) {
  return <div className={`skeleton animate-shimmer rounded-lg bg-white/[0.04] ${className}`} />;
}

export function StandoffListSkeleton() {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-void-line/70 bg-void-panel/40 p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-10" />
          </div>
          <Skeleton className="mt-3 h-2.5 w-full" />
          <Skeleton className="mt-2 h-2.5 w-4/5" />
        </div>
      ))}
    </div>
  );
}

export function ConsoleSkeleton() {
  return (
    <div className="flex h-full flex-col gap-5 p-6">
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="space-y-3">
        <Skeleton className="ml-auto h-16 w-3/4 rounded-2xl" />
        <Skeleton className="h-16 w-3/4 rounded-2xl" />
        <Skeleton className="ml-auto h-16 w-2/3 rounded-2xl" />
      </div>
    </div>
  );
}

export default Skeleton;
