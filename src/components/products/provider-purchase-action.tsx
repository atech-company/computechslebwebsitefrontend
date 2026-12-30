import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ProductCardModel } from "@/types/woocommerce";

export function ProviderPurchaseAction({ product, className }: { product: ProductCardModel; className?: string }) {
  const t = useTranslations("product");
  if (!product.purchaseUrl) {
    return <span className="self-center text-sm text-muted">{t(product.isInStock ? "catalogOnly" : "outOfStock")}</span>;
  }
  const label = t(product.onBackorder
    ? product.source === "shopify" ? "preOrderOnShopify" : "preOrderOnWhatsApp"
    : product.source === "shopify" ? "buyOnShopify" : "orderOnWhatsApp");
  return (
    <Button asChild className={className}>
      <a href={product.purchaseUrl} aria-label={`${label}: ${product.name}`}>
        <span className="truncate">{label}</span>
        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </a>
    </Button>
  );
}
