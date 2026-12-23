export default function ProductLoading() {
  return (
    <div className="site-container space-y-6 py-8" role="status" aria-live="polite">
      <span className="sr-only">Loading product</span>
      <div className="h-4 w-40 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none"/>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-subtle motion-reduce:animate-none"/>
        <div className="space-y-5">
          <div className="h-8 w-4/5 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none"/>
          <div className="h-6 w-2/5 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none"/>
          <div className="h-32 animate-pulse rounded-xl bg-surface-subtle motion-reduce:animate-none"/>
          <div className="h-12 animate-pulse rounded-xl bg-surface-subtle motion-reduce:animate-none"/>
        </div>
      </div>
    </div>
  );
}
