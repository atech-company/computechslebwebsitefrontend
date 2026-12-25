import { cache } from "react";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";
import { getAlternativeCatalog, listProviderProducts, providerTerms } from "@/lib/admin/storefront-catalog";
import { storeFetch } from "@/lib/woocommerce/store-client";
import { normalizeProduct, normalizeProducts } from "@/lib/woocommerce/normalize";
import { formatMoney, formatProductDisplayName } from "@/lib/utils";
import type {
  ProductCardModel,
  StoreBrand,
  StoreCategory,
  StoreProduct,
} from "@/types/woocommerce";

export interface ProductListParams {
  page?: number;
  perPage?: number;
  search?: string;
  category?: string | number;
  brand?: string | number;
  onSale?: boolean;
  order?: "asc" | "desc";
  orderby?:
    | "date"
    | "price"
    | "popularity"
    | "rating"
    | "title"
    | "menu_order";
  minPrice?: string;
  maxPrice?: string;
  stockStatus?: "instock" | "outofstock" | "onbackorder";
  attributes?: Array<{ taxonomy: string; slugs: string[] }>;
  attribute?: string;
  attributeTerm?: string;
  slug?: string;
  include?: number[];
  type?: string;
  featured?: boolean;
  fresh?: boolean;
}

async function catalogRevalidate(multiplier = 1) {
  const settings = await getRuntimeStoreControlSettings();
  return Math.max(15, Math.min(3600, settings.cacheSeconds * multiplier));
}

export async function getProducts(params: ProductListParams = {}): Promise<{
  products: ProductCardModel[];
  total: number;
  totalPages: number;
}> {
  const catalog = params.fresh ? await getAlternativeCatalog(true) : await getAlternativeCatalog();
  if (catalog) return listProviderProducts(catalog, params);

  const query: Record<string, string | number | boolean | undefined> = {
    page: params.page ?? 1,
    per_page: params.perPage ?? 12,
    search: params.search,
    category: params.category,
    // Store API brand filter (WooCommerce brands)
    brand: params.brand,
    on_sale: params.onSale,
    order: params.order,
    orderby: params.orderby,
    min_price: params.minPrice,
    max_price: params.maxPrice,
    stock_status: params.stockStatus,
    slug: params.slug,
    type: params.type,
    featured: params.featured,
  };

  for (const [index, filter] of (params.attributes || []).entries()) {
    query[`attributes[${index}][attribute]`] = filter.taxonomy;
    query[`attributes[${index}][slug]`] = filter.slugs.join(",");
    query[`attributes[${index}][operator]`] = "in";
  }
  if ((params.attributes?.length || 0) > 1) query.attribute_relation = "and";

  if (params.include?.length) {
    query.include = params.include.join(",");
  }

  const revalidate = await catalogRevalidate();
  const result = await storeFetch<StoreProduct[]>({
    path: "/products",
    query,
    cache: params.fresh ? "no-store" : "force-cache",
    next: params.fresh
      ? undefined
      : { revalidate, tags: ["products"] },
  });

  return {
    products: normalizeProducts(result.data || []),
    total: result.total ?? result.data?.length ?? 0,
    totalPages: result.totalPages ?? 1,
  };
}

export const getProductBySlug = cache(async function getProductBySlug(
  slug: string,
): Promise<ProductCardModel | null> {
  const { products } = await getProducts({ slug, perPage: 1 });
  return products[0] ?? null;
});

export async function getProductById(
  id: number,
): Promise<ProductCardModel | null> {
  const catalog = await getAlternativeCatalog();
  if (catalog) return catalog.find((product) => product.id === id) ?? null;
  const revalidate = await catalogRevalidate();
  const result = await storeFetch<StoreProduct>({
    path: `/products/${id}`,
    cache: "force-cache",
    next: { revalidate, tags: ["products", `product-${id}`] },
  });
  return normalizeProduct(result.data);
}

export async function getRelatedProducts(
  id: number,
  perPage = 8,
): Promise<ProductCardModel[]> {
  const catalog = await getAlternativeCatalog();
  if (catalog) {
    const product = catalog.find((item) => item.id === id);
    const listed = listProviderProducts(catalog, { perPage: catalog.length }).products.filter((item) => item.id !== id);
    const categories = new Set(product?.categories.map((item) => item.id));
    return [
      ...listed.filter((item) => item.categories.some((category) => categories.has(category.id))),
      ...listed.filter((item) => !item.categories.some((category) => categories.has(category.id))),
    ].slice(0, perPage);
  }
  const revalidate = await catalogRevalidate();
  const result = await storeFetch<StoreProduct[]>({
    path: "/products",
    query: { related: id, per_page: perPage },
    cache: "force-cache",
    next: { revalidate, tags: ["products", `related-${id}`] },
  });
  return normalizeProducts(result.data || []);
}

function uniqueById<T extends { id: number }>(items: T[]): T[] {
  const seen = new Set<number>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

const fetchAllCategories = cache(async function fetchAllCategories() {
  const catalog = await getAlternativeCatalog();
  if (catalog) return providerTerms(catalog, "categories");
  const revalidate = await catalogRevalidate(2);
  const result = await storeFetch<StoreCategory[]>({
    path: "/products/categories",
    query: { per_page: 100, hide_empty: false },
    cache: "force-cache",
    next: { revalidate, tags: ["categories"] },
  });
  return uniqueById(result.data || []);
});

export async function getCategories(params?: {
  parent?: number;
  hideEmpty?: boolean;
  perPage?: number;
}): Promise<StoreCategory[]> {
  let list = await fetchAllCategories();
  if (params?.hideEmpty ?? true) {
    list = list.filter((c) => c.count > 0);
  }
  if (params?.parent !== undefined) {
    list = list.filter((c) => c.parent === params.parent);
  }
  const limit = params?.perPage ?? 100;
  return list.slice(0, limit);
}

export async function getCategoryBySlug(
  slug: string,
): Promise<StoreCategory | null> {
  const categories = await fetchAllCategories();
  const normalized = slug.trim().toLowerCase();
  return (
    categories.find((c) => c.slug.toLowerCase() === normalized) ?? null
  );
}

/** Parent category IDs plus direct children — Store API does not auto-include descendants. */
export async function getCategoryFilterIds(
  category: StoreCategory,
): Promise<string> {
  const categories = await fetchAllCategories();
  const childIds = [
    ...new Set(
      categories.filter((c) => c.parent === category.id).map((c) => c.id),
    ),
  ];
  return [...new Set([category.id, ...childIds])].join(",");
}

export async function expandCategoryFilter(
  category?: string | number,
): Promise<string | undefined> {
  if (category === undefined || category === "") return undefined;
  const raw = String(category);
  if (raw.includes(",")) return raw;
  const categories = await fetchAllCategories();
  const id = Number(raw);
  const cat =
    Number.isFinite(id) && String(id) === raw.trim()
      ? categories.find((c) => c.id === id)
      : categories.find((c) => c.slug.toLowerCase() === raw.toLowerCase());
  if (!cat) return raw;
  return getCategoryFilterIds(cat);
}

export const getBrands = cache(async function getBrands(
  perPage = 100,
  hideEmpty = true,
): Promise<StoreBrand[]> {
  const catalog = await getAlternativeCatalog();
  if (catalog) return providerTerms(catalog, "brands").slice(0, perPage);
  const revalidate = await catalogRevalidate(2);
  const result = await storeFetch<StoreBrand[]>({
    path: "/products/brands",
    query: { per_page: perPage, hide_empty: hideEmpty },
    cache: "force-cache",
    next: { revalidate, tags: ["brands"] },
  });
  return uniqueById(result.data || []);
});

export async function getBrandBySlug(
  slug: string,
): Promise<StoreBrand | null> {
  const brands = await getBrands(100, false);
  const normalized = slug.trim().toLowerCase();
  return brands.find((b) => b.slug.toLowerCase() === normalized) ?? null;
}

export async function getProductAttributes() {
  if ((await getRuntimeStoreControlSettings()).primarySource !== "woocommerce") return [];
  const revalidate = await catalogRevalidate(3);
  const result = await storeFetch<
    Array<{
      id: number;
      name: string;
      taxonomy: string;
      type: string;
      order: string;
      has_archives: boolean;
      count: number;
    }>
  >({
    path: "/products/attributes",
    cache: "force-cache",
    next: { revalidate, tags: ["attributes"] },
  });
  return result.data || [];
}

export type CatalogFacet = { key: string; label: string; options: Array<{ value: string; label: string; count: number }> };
export async function getCatalogFacets(): Promise<CatalogFacet[]> {
  const [brands, attributes] = await Promise.all([getBrands(), getProductAttributes()]);
  const groups: CatalogFacet[] = [];
  if (brands.length) groups.push({ key: "brand", label: "Brand", options: brands.map((brand) => ({ value: brand.slug, label: brand.name, count: brand.count })) });
  const revalidate = await catalogRevalidate(2);
  const terms = await Promise.all(attributes.filter((attribute) => attribute.count > 0).map(async (attribute) => {
    const result = await storeFetch<Array<{ id: number; name: string; slug: string; count?: number }>>({ path: `/products/attributes/${attribute.id}/terms`, cache: "force-cache", next: { revalidate, tags: ["attributes"] } });
    const options = (result.data || []).filter((term) => (term.count ?? 1) > 0).map((term) => ({ value: term.slug, label: term.name, count: term.count ?? 0 }));
    return options.length ? { key: `filter_${attribute.taxonomy}`, label: attribute.name.replace(/[-_]/g, " "), options } : null;
  }));
  return [...groups, ...terms.filter((group): group is CatalogFacet => Boolean(group))];
}

export async function getCollectionData(params: {
  category?: string | number;
  calculatePriceRange?: boolean;
  calculateStockStatusCounts?: boolean;
  calculateAttributeCounts?: boolean;
}) {
  const revalidate = await catalogRevalidate();
  return storeFetch({
    path: "/products/collection-data",
    query: {
      category: params.category,
      calculate_price_range: params.calculatePriceRange ?? true,
      calculate_stock_status_counts: params.calculateStockStatusCounts ?? true,
      calculate_attribute_counts: params.calculateAttributeCounts
        ? "yes"
        : undefined,
    },
    cache: "force-cache",
    next: { revalidate, tags: ["collection-data"] },
  });
}

export async function getSearchSuggestions(term: string, limit = 8) {
  if (!term.trim()) return { products: [] as Array<{ id: number; name: string; slug: string; formattedPrice: string; image: { src: string; alt: string } | null; brands: Array<{ id: number; name: string; slug: string }> }>, categories: [] as StoreCategory[] };
  if ((await getRuntimeStoreControlSettings()).primarySource !== "woocommerce") {
    const result = await searchSuggestions(term, Math.min(10, Math.max(1, limit)));
    return {
      categories: result.categories,
      products: result.products.map(({ id, name, slug, formattedPrice, image, brands }) => ({ id, name, slug, formattedPrice, image, brands })),
    };
  }
  const revalidate = await catalogRevalidate(5);
  const [productsResult, categories] = await Promise.all([
    storeFetch<Array<Pick<StoreProduct, "id" | "name" | "slug" | "prices" | "images" | "brands">>>({
      path: "/products",
      query: {
        search: term.trim().slice(0, 80),
        per_page: Math.min(10, Math.max(1, limit)),
        _fields: "id,name,slug,prices,images,brands",
      },
      cache: "force-cache",
      next: { revalidate, tags: ["products", "search-suggestions"] },
      timeoutMs: 5_000,
      retries: 0,
    }),
    getCategories({ hideEmpty: true }),
  ]);
  const matchedCategories = categories
    .filter((c) => c.name.toLowerCase().includes(term.toLowerCase()))
    .slice(0, 5);
  const products = (productsResult.data || []).map((product) => {
    const minor = product.prices.currency_minor_unit ?? 2;
    const currency = product.prices.currency_code || "USD";
    const price = Number.parseInt(product.prices.price || "0", 10);
    const image = product.images?.[0];
    return {
      id: product.id,
      name: formatProductDisplayName(product.name),
      slug: product.slug,
      formattedPrice: formatMoney(price, minor, currency),
      image: image ? { src: image.thumbnail || image.src, alt: image.alt || product.name } : null,
      brands: product.brands || [],
    };
  });
  return { products, categories: matchedCategories };
}

/** Full product suggestions for server integrations that need stock and purchase data. */
export async function searchSuggestions(term: string, limit = 8) {
  if (!term.trim()) return { products: [] as ProductCardModel[], categories: [] as StoreCategory[] };
  const [productsResult, categories] = await Promise.all([
    getProducts({ search: term, perPage: limit }),
    getCategories({ hideEmpty: true }),
  ]);
  const matchedCategories = categories
    .filter((category) => category.name.toLowerCase().includes(term.toLowerCase()))
    .slice(0, 5);
  return { products: productsResult.products, categories: matchedCategories };
}
