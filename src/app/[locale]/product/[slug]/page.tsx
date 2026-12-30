import { getProductReviews } from "@/lib/admin/product-reviews";
import { createHash } from "node:crypto";
import { getSessionUser } from "@/lib/auth/session";
import { FeedbackForm } from "@/components/account/feedback-form";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PackageCheck, Star } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FadeIn } from "@/components/animations/fade-in";
import { ProductGallery } from "@/components/products/product-gallery";
import { ProductSpecificationIcon } from "@/components/products/product-specification-icon";
import { ProductSpecifications } from "@/components/products/product-specifications";
import { ProductPurchasePanel } from "@/components/products/product-purchase-panel";
import { ProductWhatsAppInquiry } from "@/components/products/product-whatsapp-inquiry";
import { ProductPrice } from "@/components/products/product-price";
import { ProviderPurchaseAction } from "@/components/products/provider-purchase-action";
import { ProductPageScrollReset } from "@/components/products/product-page-scroll-reset";
import { RecordRecentlyViewed } from "@/components/products/record-recently-viewed";
import { ProductGrid } from "@/components/products/product-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  extractProductSpecifications,
  getSpecificationPresentation,
} from "@/lib/product-specs";
import { getProductBySlug, getRelatedProducts } from "@/lib/woocommerce/products";
import { getServerEnv } from "@/lib/env";
import {
  formatProductDisplayName,
  getProductHeadline,
  stripHtml,
} from "@/lib/utils";
import { localizedAlternates } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) return { title: "Product", robots: { index: false, follow: true } };
  const title = formatProductDisplayName(product.name);
  const description =
    stripHtml(product.shortDescription || product.description).slice(0, 160) ||
    (locale === "ar"
      ? `تسوق ${title} من كمبيوتركس لبنان.`
      : `Shop ${title} from Computechs Lebanon.`);
  const url = `/${locale}/product/${slug}`;
  const coverVersion = createHash("sha256")
    .update(`transparent-v1:${product.images[0]?.src || product.image?.src || ""}`)
    .digest("hex")
    .slice(0, 10);
  const shareImageUrl = `${url}/opengraph-image?v=${coverVersion}`;
  return {
    title,
    description,
    alternates: localizedAlternates(locale, `/product/${slug}`),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Computechs",
      type: "website",
      locale: locale === "ar" ? "ar_LB" : "en_LB",
      alternateLocale: locale === "ar" ? "en_LB" : "ar_LB",
      images: [{ url: shareImageUrl, width: 1200, height: 630, alt: title, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImageUrl],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("product");
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [feedback,user] = await Promise.all([getProductReviews(product.id),getSessionUser()]);
  const ar=locale==="ar";
  const displayName = formatProductDisplayName(product.name);
  const headline = getProductHeadline(product.name);
  const specifications = extractProductSpecifications(product);
  const highlights = specifications.slice(0, 4);
  const site = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const productUrl = `${site}/${locale}/product/${slug}`;
  const description =
    product.shortDescription || stripHtml(product.description).slice(0, 5000);
  const conditionText = [
    product.name,
    ...product.categories.map((category) => category.name),
    ...product.attributes
      .filter((attribute) => /condition/i.test(attribute.name))
      .flatMap((attribute) => attribute.terms.map((term) => term.name)),
  ]
    .join(" ")
    .toLowerCase();
  const itemCondition = conditionText.includes("refurbished")
    ? "https://schema.org/RefurbishedCondition"
    : conditionText.includes("used")
      ? "https://schema.org/UsedCondition"
      : conditionText.includes("new")
        ? "https://schema.org/NewCondition"
        : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${productUrl}#webpage`,
        url: productUrl,
        name: displayName,
        description,
        inLanguage: locale,
        isPartOf: { "@id": `${site}/#website` },
        breadcrumb: { "@id": `${productUrl}#breadcrumb` },
        mainEntity: { "@id": `${productUrl}#product` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${productUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: t("home"),
            item: `${site}/${locale}`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: t("shop"),
            item: `${site}/${locale}/shop`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: displayName,
            item: productUrl,
          },
        ],
      },
      {
        "@type": "Product",
        "@id": `${productUrl}#product`,
        name: displayName,
        description,
        url: productUrl,
        image: product.images.map((image) => image.src),
        ...(product.sku ? { sku: product.sku } : {}),
        ...(product.brands[0]
          ? {
              brand: {
                "@type": "Brand",
                name: product.brands[0].name,
              },
            }
          : {}),
        ...(product.categories.length
          ? { category: product.categories.map((category) => category.name).join(" > ") }
          : {}),
        additionalProperty: specifications.map((attribute) => ({
          "@type": "PropertyValue",
          name: attribute.name,
          value: attribute.terms.map((term) => term.name).join(", "),
        })),
        offers: {
          "@type": "Offer",
          url: product.purchaseUrl || productUrl,
          price: product.price.toFixed(product.currencyMinorUnit),
          priceCurrency: product.currencyCode,
          availability: product.onBackorder
            ? "https://schema.org/PreOrder"
            : product.isInStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          ...(itemCondition ? { itemCondition } : {}),
          seller: {
            "@type": "Organization",
            "@id": `${site}/#organization`,
            name: "Computechs Technology",
            url: site,
          },
        },
        ...(feedback.count > 0 && Number(feedback.average.toFixed(1)) > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(feedback.average.toFixed(1)),
                reviewCount: feedback.count,
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
      },
    ],
  };
  const whatsappNumber = getServerEnv().NEXT_PUBLIC_WHATSAPP_NUMBER.replace(/\D/g, "");

  return (
    <main className="min-w-0">
      <ProductPageScrollReset productSlug={slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="site-container py-5 sm:py-8">
        <RecordRecentlyViewed productId={product.id} />

        <nav
          className="mb-4 flex min-w-0 items-center gap-2 overflow-hidden text-xs text-muted sm:mb-6 sm:text-sm"
          aria-label="Breadcrumb"
        >
          <Link href="/" className="shrink-0 transition hover:text-blue-600">
            {t("home")}
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/shop" className="shrink-0 transition hover:text-blue-600">
            {t("shop")}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="min-w-0 truncate text-foreground/75">{displayName}</span>
        </nav>

        <section className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:items-start lg:gap-10">
          <div className="min-w-0">
            <ProductGallery images={product.images} productName={displayName} />
          </div>

          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-2">
              {product.brands[0] ? (
                <Badge variant="secondary">{product.brands[0].name}</Badge>
              ) : null}
              <Badge variant={product.onBackorder ? "preorder" : product.isInStock ? "stock" : "secondary"}>
                <span className="me-1 inline-block h-1.5 w-1.5 rounded-full bg-current" />
                {product.onBackorder ? t("preOrder") : product.stockText ||
                  (product.isInStock ? t("inStock") : t("outOfStock"))}
              </Badge>
              {Number(feedback.average.toFixed(1)) > 0 ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {Number(feedback.average.toFixed(1))}
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 break-words text-2xl font-semibold leading-tight tracking-[-0.03em] text-slate-950 sm:text-3xl lg:text-[2.05rem] dark:text-white">
              {headline}
            </h1>

            {product.sku ? (
              <p className="mt-3 break-all text-sm text-muted">
                {t("sku")}:{" "}
                <span className="font-medium text-foreground/80">{product.sku}</span>
              </p>
            ) : null}

            {product.shortDescription ? (
              <p className="mt-4 break-words text-sm leading-relaxed text-foreground/75 sm:text-base">
                {product.shortDescription}
              </p>
            ) : null}

            {highlights.length ? (
              <div className="mt-5 grid min-w-0 grid-cols-2 gap-2">
                {highlights.map((attribute) => {
                  const presentation = getSpecificationPresentation(attribute.name);
                  return (
                    <a
                      key={`${attribute.id}-${attribute.name}`}
                      href="#specifications"
                      className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
                        <ProductSpecificationIcon
                          icon={presentation.icon}
                          className="h-4 w-4 text-blue-600 dark:text-cyan-400"
                        />
                        <span className="min-w-0 break-words">{attribute.name}</span>
                      </div>
                      <p className="mt-1 break-words text-sm font-semibold">
                        {attribute.terms.map((term) => term.name).join(", ")}
                      </p>
                    </a>
                  );
                })}
              </div>
            ) : null}

            {product.source ? (
              <div className="mt-6 grid gap-4 rounded-xl border border-border bg-card p-5">
                <ProductPrice product={product} />
                {product.onBackorder ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">{t("preOrderNotice")}</p> : null}
                <ProviderPurchaseAction product={product} className="w-full sm:w-fit" />
              </div>
            ) : (
              <ProductPurchasePanel product={product} />
            )}
            <ProductWhatsAppInquiry
              phone={whatsappNumber}
              productName={displayName}
              productUrl={productUrl}
              imageUrl={product.images[0]?.src || product.image?.src}
            />
          </div>
        </section>

        {specifications.length ? (
          <ProductSpecifications attributes={specifications} className="mt-10" />
        ) : null}

        {product.description ? (
          <FadeIn delay={0.08}>
            <section className="mt-10 min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-slate-950">
              <div className="mb-4 flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-cyan-400">
                  <PackageCheck className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                    {t("description")}
                  </h2>
                </div>
              </div>
              <div
                className="prose prose-slate max-w-none min-w-0 overflow-x-auto text-foreground/75 dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: product.description }}
              />
            </section>
          </FadeIn>
        ) : null}

        <section id="reviews" className="mt-10 space-y-6 rounded-2xl border border-border p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><h2 className="text-2xl font-semibold">{t("reviews")}</h2><p className="mt-2 text-muted">{feedback.count ? t("reviewSummary",{count:feedback.count,rating:Number(feedback.average.toFixed(1))}):t("noReviews")}</p></div>
            {feedback.count>0&&<div className="flex items-center gap-2 text-amber-500"><Star className="fill-current"/><strong className="text-3xl">{feedback.average.toFixed(1)}</strong><span className="text-muted">/ 5</span></div>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">{feedback.reviews.map(r=><article key={r.id} className="rounded-xl border border-border p-5"><div className="flex gap-1" aria-label={r.rating+" / 5"}>{[1,2,3,4,5].map(n=><Star key={n} size={17} className={n<=r.rating?"fill-amber-400 text-amber-400":"text-muted"}/>)}</div><p className="mt-3 whitespace-pre-wrap break-words">{r.message}</p><p className="mt-4 text-sm font-semibold">{r.display_name}</p></article>)}</div>
          {feedback.available?(user?<FeedbackForm mode="product-review" locale={locale} productSlug={product.slug}/>:<Button asChild><Link href={"/account/login?next="+encodeURIComponent("/"+locale+"/product/"+slug+"#reviews")}>{ar?"سجّل الدخول لإضافة تقييم":"Sign in to review this product"}</Link></Button>):<p className="text-sm text-muted">{ar?"التقييمات غير متاحة حالياً":"Reviews are currently unavailable."}</p>}
        </section>

        <Suspense fallback={<div className="mt-14 h-32 animate-pulse rounded-2xl bg-surface-subtle motion-reduce:animate-none" aria-hidden="true" />}>
          <RelatedProductSection productId={product.id} locale={locale} title={t("related")} shopLabel={t("shopAll")} />
        </Suspense>
      </div>
    </main>
  );
}

async function RelatedProductSection({ productId, locale, title, shopLabel }: { productId: number; locale: string; title: string; shopLabel: string }) {
  const related = await getRelatedProducts(productId, 8).catch(() => []);
  if (!related.length) return <div className="h-16 lg:hidden" />;
  return (
    <section className="mt-14 min-w-0 pb-20 lg:pb-0">
      <div className="mb-6 flex min-w-0 items-end justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <Button asChild variant="ghost"><Link href="/shop">{shopLabel}</Link></Button>
      </div>
      <ProductGrid products={related} locale={locale} />
    </section>
  );
}
