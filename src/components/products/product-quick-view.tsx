"use client";

import Image from "next/image";
import { PackageCheck, Settings2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { ProductPrice } from "@/components/products/product-price";
import { ProviderPurchaseAction } from "@/components/products/provider-purchase-action";
import { ProductSpecificationIcon } from "@/components/products/product-specification-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  extractProductSpecifications,
  getSpecificationPresentation,
} from "@/lib/product-specs";
import { formatProductDisplayName, getProductHeadline } from "@/lib/utils";
import type { ProductCardModel } from "@/types/woocommerce";

interface ProductQuickViewProps {
  product: ProductCardModel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductQuickView({
  product,
  open,
  onOpenChange,
}: ProductQuickViewProps) {
  const t = useTranslations("product");
  const highlights = extractProductSpecifications(product).slice(0, 4);
  const imageSrc = product.image?.src;
  const displayName = formatProductDisplayName(product.name);
  const headline = getProductHeadline(product.name);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="storefront-edge native-scroll max-h-[92vh] max-w-5xl overflow-y-auto border border-border bg-card p-0 shadow-lg">
        <div className="grid lg:grid-cols-[0.92fr_1.08fr]">
          <div className="catalog-stage relative min-h-56 overflow-hidden bg-photo-surface sm:min-h-[32rem]">
            <div className="absolute start-8 top-8 z-10 flex flex-wrap gap-2">
              {product.onSale ? (
                <Badge variant="sale">
                  {product.discountPercent
                    ? `-${product.discountPercent}%`
                    : t("sale")}
                </Badge>
              ) : null}
              <Badge variant={product.onBackorder ? "preorder" : product.isInStock ? "stock" : "secondary"}>
                {product.onBackorder ? t("preOrder") : product.stockText ||
                  (product.isInStock ? t("inStock") : t("outOfStock"))}
              </Badge>
            </div>

            <div className="absolute inset-1/4 rounded-full bg-blue-400/15 blur-3xl" />
            {imageSrc ? (
              <div className="absolute inset-0 p-5 sm:p-10">
                <div className="relative h-full w-full">
                  <Image
                    src={imageSrc}
                    alt={product.image?.alt || displayName}
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-contain object-center transition-transform duration-500 hover:scale-[1.04]"
                  />
                </div>
              </div>
            ) : (
              <div className="relative flex h-full items-center justify-center text-muted">
                {t("noImage")}
              </div>
            )}
          </div>

          <div className="flex flex-col p-6 sm:p-9 lg:p-10">
            <DialogHeader className="pe-8 text-start">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-cyan-400">
                <Sparkles className="h-4 w-4" />
                {product.brands[0]?.name || t("featuredTech")}
              </div>
              <DialogTitle className="text-2xl leading-tight sm:text-3xl">
                {headline}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {t("quickViewDescription")}
              </DialogDescription>
            </DialogHeader>

            <ProductPrice product={product} className="mt-5 text-lg" />

            {product.shortDescription ? (
              <p className="mt-5 line-clamp-3 text-base leading-relaxed text-muted">
                {product.shortDescription}
              </p>
            ) : null}
            {product.onBackorder ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{t("preOrderNotice")}</p> : null}

            {highlights.length ? (
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                {highlights.map((attribute) => {
                  const presentation = getSpecificationPresentation(attribute.name);
                  return (
                    <div
                      key={`${attribute.id}-${attribute.name}`}
                      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div className="flex items-center gap-2 text-sm text-muted">
                        <ProductSpecificationIcon
                          icon={presentation.icon}
                          className="h-4 w-4 text-blue-600 dark:text-cyan-400"
                        />
                        <span className="truncate">{attribute.name}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm font-semibold">
                        {attribute.terms.map((term) => term.name).join(", ")}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-auto pt-7">
              {product.source ? (
                <ProviderPurchaseAction product={product} className="w-full" />
              ) : product.hasOptions ? (
                <Button asChild size="lg" className="w-full">
                  <Link href={`/product/${product.slug}`}>
                    <Settings2 className="h-4 w-4" />
                    {t("chooseOptions")}
                  </Link>
                </Button>
              ) : (
                <AddToCartButton
                  productId={product.id}
                  isPurchasable={product.isPurchasable}
                  isInStock={product.isInStock}
                  onBackorder={product.onBackorder}
                  minQuantity={product.addToCart.minimum}
                  maxQuantity={product.addToCart.maximum}
                  showBuyNow={false}
                  openCartOnSuccess
                />
              )}

              <Button asChild variant="ghost" className="mt-2 w-full">
                <Link href={`/product/${product.slug}`}>
                  <PackageCheck className="h-4 w-4" />
                  {t("viewFullDetails")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
