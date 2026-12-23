import type { ProductCardModel } from "@/types/woocommerce";
import { cn } from "@/lib/utils";

interface ProductPriceProps {
  product: ProductCardModel;
  className?: string;
}

export function ProductPrice({ product, className }: ProductPriceProps) {
  return (
    <div className={cn("flex flex-wrap items-baseline gap-2", className)}>
      <span className="text-base font-bold tracking-[-0.02em] text-foreground sm:text-lg">
        {product.formattedPrice}
      </span>
      {product.onSale ? (
        <span className="text-[11px] font-medium text-muted line-through sm:text-xs">
          {product.formattedRegularPrice}
        </span>
      ) : null}
    </div>
  );
}
