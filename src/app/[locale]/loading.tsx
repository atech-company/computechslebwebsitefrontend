import { ProductGridSkeleton } from "@/components/products/product-grid-skeleton";

export default function StorefrontLoading() {
  return (
    <div className="site-container py-8" role="status" aria-live="polite">
      <span className="sr-only">Loading storefront</span>
      <div className="mb-8 h-8 w-48 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
      <ProductGridSkeleton />
    </div>
  );
}
