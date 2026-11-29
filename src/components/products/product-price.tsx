import type { ProductCardModel } from "@/types/woocommerce";
import { cn } from "@/lib/utils";

interface ProductPriceProps {
  product: ProductCardModel;
  className?: string;
}

export function ProductPrice({ product, className }: ProductPriceProps) {
  return (
    <div className={cn("flex flex-wrap items-baseline gap-2", className)}>
      <span className="text-lg font-bold tracking-tight text-foreground">
        {product.formattedPrice}
      </span>
      {product.onSale ? (
        <span className="text-xs text-muted line-through sm:text-sm">
          {product.formattedRegularPrice}
        </span>
      ) : null}
    </div>
  );
}
