import { SearchX } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import { catalogGridClass, type GridView } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/i18n/routing";
import type { ProductCardModel } from "@/types/woocommerce";

interface ProductGridProps {
  products: ProductCardModel[];
  locale?: AppLocale | string;
  className?: string;
  columns?: GridView;
}

export function ProductGrid({
  products,
  locale = "en",
  className,
  columns = 5,
}: ProductGridProps) {
  const uniqueProducts = products.filter(
    (product, index, collection) =>
      collection.findIndex((candidate) => candidate.id === product.id) === index,
  );
  if (!uniqueProducts.length) {
    return (
      <div className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
        <div>
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-surface-subtle text-muted">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-semibold text-foreground">No products found</p>
          <p className="mt-1 text-sm text-muted">Try clearing a filter or using a broader search.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-3 sm:gap-4 lg:gap-5",
        catalogGridClass(columns),
        className,
      )}
    >
      {uniqueProducts.map((product) => (
        <ProductCard key={product.id} product={product} locale={locale} />
      ))}
    </div>
  );
}
