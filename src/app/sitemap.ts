import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getServerEnv } from "@/lib/env";
import { routing } from "@/i18n/routing";
import { getProducts, getCategories, getBrands } from "@/lib/woocommerce/products";

const PAGE_SIZE = 100;

async function getAllProducts() {
  const firstPage = await getProducts({ page: 1, perPage: PAGE_SIZE });
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
      getProducts({ page: index + 2, perPage: PAGE_SIZE }),
    ),
  );
  const products = [firstPage, ...remainingPages].flatMap((page) => page.products);

  return [...new Map(products.map((product) => [product.id, product])).values()];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Do not bake an incomplete sitemap into the build during an upstream outage.
  await connection();
  const site = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const languageAlternates = (path: string) => ({
    languages: {
      en: `${site}/en${path}`,
      ar: `${site}/ar${path}`,
      "x-default": `${site}/en${path}`,
    },
  });
  const staticRoutes = [
    { path: "", changeFrequency: "daily" as const, priority: 1 },
    { path: "/shop", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/categories", changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/deals", changeFrequency: "daily" as const, priority: 0.9 },
    { path: "/brands", changeFrequency: "weekly" as const, priority: 0.7 },
    { path: "/ai", changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/about", changeFrequency: "monthly" as const, priority: 0.5 },
    { path: "/contact", changeFrequency: "monthly" as const, priority: 0.5 },
    { path: "/returns", changeFrequency: "monthly" as const, priority: 0.4 },
  ].flatMap(({ path, changeFrequency, priority }) =>
    routing.locales.map((locale) => ({
        url: `${site}/${locale}${path}`,
        changeFrequency,
        priority,
        alternates: languageAlternates(path),
      })),
  );

  try {
    const [products, categories, brands] = await Promise.all([
      getAllProducts(),
      getCategories({ hideEmpty: true }),
      getBrands(),
    ]);

    const productUrls = products.flatMap((product) =>
      routing.locales.map((locale) => ({
        url: `${site}/${locale}/product/${product.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.9,
        images: product.images.map((image) => image.src),
        alternates: languageAlternates(`/product/${product.slug}`),
      })),
    );
    const categoryUrls = categories.flatMap((category) =>
      routing.locales.map((locale) => ({
        url: `${site}/${locale}/category/${category.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.8,
        ...(category.image?.src ? { images: [category.image.src] } : {}),
        alternates: languageAlternates(`/category/${category.slug}`),
      })),
    );
    const brandUrls = brands.filter((brand) => brand.count > 0).flatMap((brand) =>
      routing.locales.map((locale) => ({
        url: `${site}/${locale}/brands/${brand.slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.7,
        ...(brand.image?.src ? { images: [brand.image.src] } : {}),
        alternates: languageAlternates(`/brands/${brand.slug}`),
      })),
    );

    return [...staticRoutes, ...productUrls, ...categoryUrls, ...brandUrls];
  } catch {
    return staticRoutes;
  }
}
