// Loading placeholder for private pages (the <Suspense> fallback).
export function PageSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-10 w-72 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}
