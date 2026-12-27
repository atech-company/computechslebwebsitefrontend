import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { FadeIn } from "@/components/animations/fade-in";
import { CatalogFilters } from "@/components/products/catalog-filters";
import { CatalogPagination } from "@/components/products/catalog-pagination";
import { ProductGrid } from "@/components/products/product-grid";
import { type CatalogSearchParams, parseGridView } from "@/lib/catalog";
import { resolveCatalogListParams } from "@/lib/catalog-server";
import { stripHtml } from "@/lib/utils";
import { getBrandBySlug, getProducts } from "@/lib/woocommerce/products";
import { localizedAlternates } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
};

export async function generateMetadata({ params }: Props) {
  const { slug, locale } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return { title: "Brand", robots: { index: false, follow: true } };
  return {
    title: brand.name,
    alternates: localizedAlternates(locale, `/brands/${brand.slug}`),
    description: stripHtml(brand.description || "").slice(0, 160) ||
      (locale === "ar"
        ? `تصفح منتجات ${brand.name} المتوفرة لدى كمبيوتركس لبنان.`
        : `Explore available ${brand.name} products at Computechs Lebanon.`),
    robots: brand.count > 0 ? undefined : { index: false, follow: true },
  };
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const tNav = await getTranslations("nav");
  const tCommon = await getTranslations("common");

  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const listParams = await resolveCatalogListParams({ ...sp, brand: String(brand.id) }, {
    brand: brand.id,
    orderby: "date",
    order: "desc",
  });

  const result = await getProducts(listParams);

  return (
    <div className="site-container py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: tNav("brands"), href: "/brands" },
          { label: brand.name },
        ]}
      />

      <FadeIn>
        <div className="mb-8">
          {brand.image?.src ? <div className="mb-4 flex h-24 w-40 items-center justify-center rounded-xl border border-border bg-white p-3"><Image src={brand.image.src} alt={brand.name} width={140} height={75} className="max-h-full w-auto max-w-full object-contain" /></div> : null}
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {brand.name}
          </h1>
          {brand.description ? (
            <div
              className="prose prose-sm mt-3 max-w-3xl text-muted dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: brand.description }}
            />
          ) : brand.count > 0 ? (
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
              {locale === "ar"
                ? `تصفح منتجات ${brand.name} المتوفرة لدى كمبيوتركس لبنان.`
                : `Explore available ${brand.name} products at Computechs Lebanon.`}
            </p>
          ) : (
            <p className="mt-2 text-muted">
              {result.total} product{result.total === 1 ? "" : "s"}
            </p>
          )}
        </div>

        <CatalogFilters
          values={sp}
          showCategory={false}
          showOnSale
          resultCount={result.total}
          hiddenFields={{ brand: String(brand.id) }}
        >
          {result.products.length ? (
            <ProductGrid
              products={result.products}
              locale={locale}
              columns={parseGridView(sp.view)}
            />
          ) : (
            <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">
              {tCommon("noResults")}
            </p>
          )}
          <CatalogPagination
            pathname={`/brands/${slug}`}
            page={listParams.page ?? 1}
            totalPages={result.totalPages}
            searchParams={sp}
          />
        </CatalogFilters>
      </FadeIn>
    </div>
  );
}
