export function SkeletonBlock({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-2xl bg-rosewash-200/55 motion-reduce:animate-none ${className}`.trim()}
    />
  );
}

export function OverviewCardsSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      role="status"
      aria-label="Loading reading slots"
    >
      {[0, 1, 2, 3].map((idx) => (
        <div key={idx} className="sweety-card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-9 w-9 rounded-xl" />
            <SkeletonBlock className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-7 w-24" />
          <SkeletonBlock className="mt-1 h-11 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function ReadingsListSkeleton({ rows = 6 }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading readings">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/55 px-4 py-3.5"
        >
          <div className="flex flex-1 items-center gap-4">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-32" />
            <SkeletonBlock className="hidden h-4 w-20 sm:block" />
          </div>
          <SkeletonBlock className="h-8 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}
