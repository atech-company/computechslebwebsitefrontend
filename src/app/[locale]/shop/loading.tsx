import { ProductGridSkeleton } from "@/components/products/product-grid-skeleton";

export default function ShopLoading() {
  return (
    <div className="site-container py-8" role="status" aria-live="polite">
      <span className="sr-only">Loading catalog</span>
      <div className="mb-6 space-y-3">
        <div className="h-9 w-40 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
      </div>
      <div className="grid gap-7 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        <div className="hidden h-[34rem] animate-pulse rounded-2xl bg-surface-subtle motion-reduce:animate-none lg:block" />
        <div>
          <div className="mb-6 h-16 animate-pulse rounded-xl bg-surface-subtle motion-reduce:animate-none" />
          <ProductGridSkeleton />
        </div>
      </div>
    </div>
  );
}
