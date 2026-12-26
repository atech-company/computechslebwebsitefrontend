import { getTranslations, setRequestLocale } from "next-intl/server";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { FadeIn } from "@/components/animations/fade-in";
import { CatalogFilters } from "@/components/products/catalog-filters";
import { CatalogPagination } from "@/components/products/catalog-pagination";
import { ProductGrid } from "@/components/products/product-grid";
import { type CatalogSearchParams, parseGridView } from "@/lib/catalog";
import { resolveCatalogListParams } from "@/lib/catalog-server";
import { getCategories, getCatalogFacets, getProducts } from "@/lib/woocommerce/products";
import { localizedAlternates } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<CatalogSearchParams>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return {
    title: t("shop"),
    description:
      locale === "ar"
        ? "تصفح أجهزة الكمبيوتر والإلكترونيات المتوفرة من كمبيوتركس لبنان."
        : "Shop laptops, computer components, monitors, and accessories from Computechs Lebanon.",
    alternates: localizedAlternates(locale, "/shop"),
  };
}

export default async function ShopPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const tNav = await getTranslations("nav");
  const tCommon = await getTranslations("common");

  const listParams = await resolveCatalogListParams(sp, {
    orderby: "date",
    order: "desc",
  });

  const [result, categories, facets] = await Promise.all([
    getProducts(listParams),
    getCategories({ hideEmpty: true }),
    getCatalogFacets(),
  ]);

  return (
    <div className="site-container py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: tNav("shop") },
        ]}
      />

      <FadeIn>
        <div className="mb-8">
          <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            {tNav("shop")}
          </h1>
          <p className="mt-2 text-muted">
            {result.total} product{result.total === 1 ? "" : "s"}
          </p>
        </div>

        <CatalogFilters
          values={sp}
          categories={categories}
          resultCount={result.total}
          facets={facets}
        >
          {result.products.length ? (
            <ProductGrid
              products={result.products}
              locale={locale}
              columns={parseGridView(sp.view)}
            />
          ) : (
            <p className="premium-surface p-10 text-center text-muted">
              {tCommon("noResults")}
            </p>
          )}
          <CatalogPagination
            pathname="/shop"
            page={listParams.page ?? 1}
            totalPages={result.totalPages}
            searchParams={sp}
          />
        </CatalogFilters>
      </FadeIn>
    </div>
  );
}
