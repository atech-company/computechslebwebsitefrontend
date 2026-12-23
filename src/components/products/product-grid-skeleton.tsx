import { cn } from "@/lib/utils";

export function ProductGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4", className)}
      aria-label="Loading products"
      aria-busy="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-border bg-card"
        >
          <div className="aspect-[5/4] animate-pulse bg-surface-subtle motion-reduce:animate-none sm:aspect-[4/3]" />
          <div className="space-y-3 p-3">
            <div className="h-3 w-2/5 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
            <div className="h-4 w-full animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
            <div className="h-4 w-4/5 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
            <div className="h-5 w-1/2 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none" />
            <div className="h-9 w-full animate-pulse rounded-xl bg-surface-subtle motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}
