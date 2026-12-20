// Reusable loading placeholders. They keep the layout stable while data, images
// or another page are still arriving, instead of showing an empty white screen.
// The shimmer itself lives in index.css (.skeleton) so reduced-motion is honoured.

export function Skeleton({ className = "", ...rest }) {
  return <div aria-hidden="true" className={`skeleton rounded-lg ${className}`} {...rest} />;
}

export function SkeletonText({ lines = 3, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={`h-4 ${index === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = "" }) {
  return (
    <div className={`overflow-hidden rounded-3xl bg-white p-3 shadow-sm ${className}`} aria-hidden="true">
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="mt-5 h-5 w-2/3" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-4/5" />
    </div>
  );
}

// Used by App.jsx (route changes) and main.jsx (first paint before site info arrives).
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page" className="min-h-screen bg-cream">
      <div className="border-b border-line bg-white">
        <div className="container-x flex h-16 items-center justify-between gap-6">
          <Skeleton className="h-8 w-32" />
          <div className="hidden gap-4 md:flex">
            {[0, 1, 2, 3, 4].map((index) => <Skeleton key={index} className="h-4 w-16" />)}
          </div>
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>
      <div className="container-x py-16">
        <Skeleton className="mx-auto h-4 w-40" />
        <Skeleton className="mx-auto mt-6 h-12 w-2/3 max-w-xl" />
        <Skeleton className="mx-auto mt-6 h-4 w-full max-w-2xl" />
        <Skeleton className="mx-auto mt-3 h-4 w-5/6 max-w-xl" />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => <SkeletonCard key={index} />)}
        </div>
      </div>
    </div>
  );
}

export default Skeleton;
