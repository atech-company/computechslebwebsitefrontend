"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  Check,
  Eye,
  GitCompareArrows,
  Heart,
  LoaderCircle,
  Settings2,
  ShoppingCart,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductPrice } from "@/components/products/product-price";
import { ProviderPurchaseAction } from "@/components/products/provider-purchase-action";
import { useAddToCart } from "@/hooks/use-cart";
import { useCompareStore } from "@/stores/compare-store";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn, formatMoney, getProductCardSpecs, getProductCardTitle } from "@/lib/utils";
import type { ProductCardModel } from "@/types/woocommerce";
import type { AppLocale } from "@/i18n/routing";

const ProductQuickView = dynamic(
  () =>
    import("@/components/products/product-quick-view").then(
      (mod) => mod.ProductQuickView,
    ),
  { ssr: false },
);

interface ProductCardProps {
  product: ProductCardModel;
  locale?: AppLocale | string;
  className?: string;
}

export function ProductCard({
  product,
  locale = "en",
  className,
}: ProductCardProps) {
  const t = useTranslations("product");
  const mounted = useHydrated();
  const wished = useWishlistStore((s) => s.has(product.id));
  const toggleWish = useWishlistStore((s) => s.toggle);
  const compared = useCompareStore((s) => s.has(product.id));
  const toggleCompare = useCompareStore((s) => s.toggle);
  const setCartDrawerOpen = useUiStore((s) => s.setCartDrawerOpen);
  const addToCart = useAddToCart();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [hoveringImage, setHoveringImage] = useState(false);
  const [alternateRequested, setAlternateRequested] = useState(false);
  const [alternateReady, setAlternateReady] = useState(false);

  const isWished = mounted && wished;
  const isCompared = mounted && compared;
  const gallery = (product.images || []).filter((image) => image.src);
  const primary = gallery[0] || (product.image?.src ? product.image : null);
  const alternate = gallery.find((image) => image.src !== primary?.src) || null;
  // WooCommerce thumbnails can be pre-cropped. Use the original image first so
  // object-contain can display the complete product without cutting off edges.
  const primarySrc = primary?.src || primary?.thumbnail;
  const alternateSrc = alternate?.src || alternate?.thumbnail;
  const displayName = getProductCardTitle(product);
  const specification = getProductCardSpecs(product);
  const specificationIsSku = specification.startsWith("SKU ");
  const added = addToCart.isSuccess && !addToCart.isPending;
  const actionLabel = added
    ? t("added")
    : product.onBackorder
      ? t("preOrder")
    : !product.isInStock
      ? t("outOfStock")
      : t("addToCart");
  const savings = product.regularPrice - product.price;
  const formattedSavings = formatMoney(
    savings * 10 ** product.currencyMinorUnit,
    product.currencyMinorUnit,
    product.currencyCode,
  );

  const handleAddToCart = async () => {
    setCartDrawerOpen(true);
    try {
      await addToCart.mutateAsync({
        id: product.id,
        quantity: product.addToCart.minimum || 1,
      });
    } catch {
      // The mutation restores the cart and reports the API error.
    }
  };

  return (
    <article
      className={cn(
        "perf-product-card premium-surface group relative flex min-w-0 flex-col overflow-hidden",
        className,
      )}
      data-locale={locale}
    >
      <div
        className="catalog-stage relative overflow-hidden border-b border-border bg-transparent"
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          setHoveringImage(true);
          if (alternateSrc) setAlternateRequested(true);
        }}
        onPointerLeave={() => setHoveringImage(false)}
      >
        <Link
          href={`/product/${product.slug}`}
          className="absolute inset-0 block"
          aria-label={displayName}
        >
          {primarySrc ? (
            <span className="absolute inset-0 py-2 ps-2 pe-8 sm:p-3">
              <span className="relative block h-full w-full">
                <Image
                  src={primarySrc}
                  alt={primary?.alt || displayName}
                  fill
                  sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, (max-width: 1679px) 25vw, 20vw"
                  className={cn(
                    "store-card-image object-contain object-center motion-reduce:transition-none",
                    hoveringImage && alternateReady && "opacity-0",
                  )}
                />
                {alternateRequested && alternateSrc ? (
                  <Image
                    src={alternateSrc}
                    alt=""
                    fill
                    sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, (max-width: 1679px) 25vw, 20vw"
                    onLoad={() => setAlternateReady(true)}
                    className={cn(
                      "store-card-image object-contain object-center motion-reduce:transition-none",
                      hoveringImage && alternateReady ? "opacity-100" : "opacity-0",
                    )}
                  />
                ) : null}
              </span>
            </span>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              {t("noImage")}
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute start-2 top-2 z-10 flex max-w-[calc(100%-3.25rem)] flex-wrap gap-1.5 sm:start-3 sm:top-3 sm:max-w-[calc(100%-4rem)]">
          {product.onSale ? (
            <Badge
              variant="sale"
              className="h-6 border-0 px-2 text-[11px] font-semibold sm:px-2.5 sm:text-xs"
            >
              {product.discountPercent
                ? `-${product.discountPercent}%`
                : t("sale")}
            </Badge>
          ) : null}
          <Badge
            variant={product.onBackorder ? "preorder" : product.isInStock ? "stock" : "secondary"}
            className="hidden sm:inline-flex"
          >
            {product.onBackorder ? t("preOrder") : product.stockText ||
              (product.isInStock ? t("inStock") : t("outOfStock"))}
          </Badge>
        </div>

        <div className="pointer-events-auto absolute end-2 top-2 z-10 flex flex-col gap-1.5 sm:end-3 sm:top-3">
            <Button
              type="button"
              size="icon"
              variant="outline"
              className={cn(
                "h-8 w-8 rounded-full border-border bg-interactive text-interactive-foreground shadow-sm hover:border-cyan hover:bg-interactive-hover hover:text-cyan sm:h-9 sm:w-9",
                isWished &&
                  "border-cyan bg-accent text-white",
              )}
              aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={isWished}
              onClick={() => toggleWish(product.id)}
            >
              <Heart className={cn("h-4 w-4", isWished && "fill-current")} />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className={cn(
                "h-8 w-8 rounded-full border-border bg-interactive text-interactive-foreground shadow-sm hover:border-cyan hover:bg-interactive-hover hover:text-cyan sm:h-9 sm:w-9",
                isCompared &&
                  "border-cyan bg-accent text-white",
              )}
              aria-label={isCompared ? "Remove from compare" : "Add to compare"}
              aria-pressed={isCompared}
              onClick={() => toggleCompare(product.id)}
            >
              <GitCompareArrows className="h-4 w-4" />
            </Button>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5 sm:p-3">
        <div className="flex min-h-4 items-center justify-between gap-2">
          {product.brands?.[0] ? (
            <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted">
              {product.brands[0].name}
            </p>
          ) : <span />}
          <span className={cn("shrink-0 text-[11px] font-medium", product.onBackorder ? "text-amber-700 dark:text-amber-300" : product.isInStock ? "text-success" : "text-danger")}>
            {product.onBackorder ? t("preOrder") : product.isInStock ? t("inStock") : t("outOfStock")}
          </span>
        </div>
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 min-h-9 text-[13px] font-semibold leading-[1.125rem] text-foreground transition-colors hover:text-accent sm:text-sm sm:leading-5"
        >
          {displayName}
        </Link>
        <p
          className={cn(
            "line-clamp-1 min-h-4 text-[11px] text-muted sm:text-xs",
            specificationIsSku && "max-sm:hidden",
          )}
          title={specification}
        >
          {specification || "\u00a0"}
        </p>
        <ProductPrice product={product} className="mt-auto pt-1" />
        {product.onSale && savings > 0 ? (
          <p className="text-[11px] font-semibold text-success sm:text-xs">
            Save {formattedSavings}
          </p>
        ) : null}
        {product.attributes?.find((attribute) => /condition/i.test(attribute.name))?.terms?.[0]?.name ? <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{product.attributes.find((attribute) => /condition/i.test(attribute.name))?.terms?.[0]?.name}</p> : null}

        <div className="product-card-actions mt-1.5 grid min-w-0 grid-cols-[auto_1fr] gap-2 border-t border-border pt-2.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="product-card-quick w-10 min-w-0 border-border bg-interactive px-0 text-interactive-foreground hover:border-cyan hover:bg-interactive-hover hover:text-cyan sm:w-auto sm:px-3 [&_span]:max-sm:sr-only"
            aria-label={`${t("quickView")}: ${displayName}`}
            title={t("quickView")}
            onClick={() => setQuickViewOpen(true)}
          >
            <Eye className="h-4 w-4" />
            <span className="product-card-quick-label">{t("quickView")}</span>
          </Button>
          {product.source ? (
            <ProviderPurchaseAction product={product} className="h-9 min-w-0 px-2 text-xs" />
          ) : product.hasOptions ? (
            <Button asChild size="sm" className="w-full min-w-0 px-2 sm:px-3">
              <Link href={`/product/${product.slug}`}>
                <Settings2 className="h-4 w-4" />
                <span className="hidden sm:inline">{t("chooseOptions")}</span>
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={handleAddToCart}
              disabled={!product.isPurchasable || (!product.isInStock && !product.onBackorder) || addToCart.isPending}
              className="product-card-primary w-full min-w-0 overflow-hidden bg-accent px-2 text-white shadow-sm hover:bg-accent-hover sm:px-3 disabled:border-border disabled:bg-surface-subtle disabled:text-muted disabled:opacity-100"
              aria-label={`${actionLabel}: ${displayName}`}
              aria-live="polite"
            >
              {addToCart.isPending ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : added ? (
                <Check className="h-4 w-4" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              <span className="product-card-primary-label hidden min-w-0 truncate sm:inline">
                {actionLabel}
              </span>
            </Button>
          )}
        </div>
      </div>
      {quickViewOpen ? (
        <ProductQuickView
          product={product}
          open={quickViewOpen}
          onOpenChange={setQuickViewOpen}
        />
      ) : null}
    </article>
  );
}
