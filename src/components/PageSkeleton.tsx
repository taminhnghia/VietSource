export function PageSkeleton() {
  return (
    <div className="space-y-6 vs-view-enter" aria-busy="true" aria-label="Loading view">
      {/* Hero Skeleton */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="h-3.5 w-44 rounded-md vs-shimmer" />
        <div className="h-8 w-3/4 max-w-xl rounded-lg vs-shimmer" />
        <div className="h-4 w-2/3 max-w-2xl rounded-md vs-shimmer" />
        <div className="flex gap-3 pt-2">
          <div className="h-10 w-36 rounded-xl vs-shimmer" />
          <div className="h-10 w-32 rounded-xl vs-shimmer" />
        </div>
      </div>

      {/* 3-Column Card Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden"
          >
            <div className="aspect-[16/10] w-full vs-shimmer" />
            <div className="p-5 space-y-3">
              <div className="h-3 w-28 rounded vs-shimmer" />
              <div className="h-5 w-4/5 rounded vs-shimmer" />
              <div className="h-4 w-1/2 rounded vs-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
