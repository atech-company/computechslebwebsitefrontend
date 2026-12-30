import "server-only";

import { unstable_cache } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { cache } from "react";
import type { AdminProduct } from "@/lib/admin/commerce";
import { ensureAdminSchema, getAdminDb } from "@/lib/admin/db";
import { getRuntimeStoreControlSettings, type StoreControlSettings } from "@/lib/admin/store-control";
import type { ProductCardModel, StoreTerm } from "@/types/woocommerce";
import { formatMoney, stripHtml } from "@/lib/utils";
import type { ProductListParams } from "@/lib/woocommerce/products";

const storefrontProductsQuery = `query StorefrontCatalog($after: String) {
  products(first: 50, after: $after, sortKey: CREATED_AT, reverse: true) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id title handle vendor description descriptionHtml onlineStoreUrl availableForSale
      images(first: 20) { nodes { id url altText } }
      collections(first: 20) { nodes { id title handle } }
      selectedOrFirstAvailableVariant {
        sku price { amount currencyCode } compareAtPrice { amount currencyCode } currentlyNotInStock
      }
    }
  }
}`;

type Money = { amount: string; currencyCode: string };
type ShopifyNode = {
  id: string;
  title: string;
  handle: string;
  vendor: string;
  description: string;
  descriptionHtml: string;
  onlineStoreUrl: string | null;
  availableForSale: boolean;
  images: { nodes: Array<{ id: string | null; url: string; altText: string | null }> };
  collections: { nodes: Array<{ id: string; title: string; handle: string }> };
  selectedOrFirstAvailableVariant: { sku: string | null; price: Money; compareAtPrice: Money | null; currentlyNotInStock: boolean } | null;
};

const shopifyDomainPattern = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.myshopify\.com$/i;

export function shopifyStorefrontConfigured(settings: StoreControlSettings) {
  return shopifyDomainPattern.test(settings.shopifyDomain) && Boolean(settings.shopifyStorefrontAccessToken);
}

async function readShopifyPage(settings: StoreControlSettings, after: string | null, fresh = false) {
  if (!shopifyStorefrontConfigured(settings)) {
    throw new Error("Set a valid myshopify.com domain and Storefront API access token.");
  }
  const response = await fetch(`https://${settings.shopifyDomain}/api/${settings.shopifyApiVersion}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": settings.shopifyStorefrontAccessToken,
    },
    body: JSON.stringify({ query: storefrontProductsQuery, variables: { after } }),
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
    ...(fresh ? { cache: "no-store" as const } : {
      cache: "force-cache" as const,
      next: { revalidate: settings.cacheSeconds, tags: ["products", "store-control"] },
    }),
  });
  const result = await response.json() as {
    errors?: unknown[];
    data?: { products?: { nodes: ShopifyNode[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } };
  };
  if (!response.ok || result.errors?.length || !result.data?.products) {
    throw new Error(`Shopify Storefront API request failed (${response.status}). Check the token and product access.`);
  }
  return result.data.products;
}

export async function verifyShopifyStorefront(settings: StoreControlSettings) {
  const page = await readShopifyPage(settings, null, true);
  return page.nodes.length;
}

// Keep the numeric IDs expected by wishlist, comparison, and recently viewed.
// Reserve separate, safe integer ranges for the alternative providers.
function shopifyId(gid: string) {
  const id = Number(gid.split("/").at(-1));
  if (!Number.isSafeInteger(id) || id < 1 || id >= 1_000_000_000_000_000) {
    throw new Error("Unrecognized Shopify product or collection ID.");
  }
  return 1_000_000_000_000_000 + id;
}

function localId(id: number) {
  return 2_000_000_000_000_000 + id;
}

export function providerProductId(source: "shopify" | "database", id: number | string) {
  return source === "shopify" ? shopifyId(String(id)) : localId(Number(id));
}

function slugFor(value: string) {
  return value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
}

function term(name: string, slug: string): StoreTerm {
  let id = 0;
  for (const character of slug) id = (Math.imul(id, 31) + character.codePointAt(0)!) >>> 0;
  return { id, name, slug };
}

function priceFields(price: number, regularPrice: number, currencyCode: string) {
  const currencyMinorUnit = new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode })
    .resolvedOptions().maximumFractionDigits ?? 2;
  const minor = 10 ** currencyMinorUnit;
  const onSale = regularPrice > price;
  return {
    price, regularPrice, onSale, currencyCode, currencyMinorUnit,
    salePrice: price,
    formattedPrice: formatMoney(Math.round(price * minor), currencyMinorUnit, currencyCode),
    formattedRegularPrice: formatMoney(Math.round(regularPrice * minor), currencyMinorUnit, currencyCode),
    discountPercent: onSale ? Math.round((1 - price / regularPrice) * 100) : null,
  };
}

const unavailableCart = { text: "", description: "", url: "", single_text: "", minimum: 1, maximum: 1, multiple_of: 1 };
type CatalogEntry = ProductCardModel & { featured?: boolean; onBackorder?: boolean; visibility?: AdminProduct["catalog_visibility"] };

function mapShopifyProduct(product: ShopifyNode): CatalogEntry {
  const variant = product.selectedOrFirstAvailableVariant;
  const currency = variant?.price.currencyCode || "USD";
  const price = Number(variant?.price.amount || 0);
  const compareAt = variant?.compareAtPrice?.currencyCode === currency ? Number(variant.compareAtPrice.amount) : price;
  const purchaseUrl = product.availableForSale && product.onlineStoreUrl?.startsWith("https://") ? product.onlineStoreUrl : undefined;
  const images = product.images.nodes.map((item, index) => ({ id: index + 1, src: item.url, alt: item.altText || product.title }));
  const vendorSlug = slugFor(product.vendor);
  return {
    ...priceFields(price, Math.max(price, compareAt), currency),
    id: shopifyId(product.id), source: "shopify", purchaseUrl,
    name: product.title, slug: product.handle, sku: variant?.sku || "",
    permalink: product.onlineStoreUrl || "",
    description: product.descriptionHtml, shortDescription: product.description,
    images, image: images[0] ?? null,
    categories: product.collections.nodes.map((item) => ({ id: shopifyId(item.id), name: item.title, slug: item.handle })),
    brands: vendorSlug ? [term(product.vendor, vendorSlug)] : [], attributes: [],
    isInStock: product.availableForSale,
    onBackorder: product.availableForSale && Boolean(variant?.currentlyNotInStock),
    stockText: "", lowStockRemaining: null,
    isPurchasable: false, hasOptions: false, type: "external",
    reviewCount: 0, averageRating: 0, addToCart: unavailableCart,
  };
}

type LocalRow = RowDataPacket & { id: number; product_json: string | AdminProduct };

async function readLocalCatalog() {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().query<LocalRow[]>(
    "SELECT id, product_json FROM admin_catalog_products WHERE status = 'publish' ORDER BY updated_at DESC, id DESC",
  );
  return rows.map((row) => ({ id: Number(row.id), product: typeof row.product_json === "string" ? JSON.parse(row.product_json) as AdminProduct : row.product_json }));
}

const cachedLocalCatalog = unstable_cache(readLocalCatalog, ["published-admin-catalog"], { tags: ["products", "store-control"] });

function mapLocalProduct(id: number, product: AdminProduct, settings: StoreControlSettings): CatalogEntry {
  const price = Number(product.sale_price || product.regular_price);
  const images = product.images.map((item, index) => ({ id: index + 1, src: item.src, alt: item.alt || product.name }));
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  const noStock = product.manage_stock && (product.stock_quantity ?? 0) <= 0;
  const onBackorder = noStock && (product.backorders === "notify" || product.backorders === "yes" || product.stock_status === "onbackorder");
  const available = noStock ? onBackorder : product.stock_status !== "outofstock";
  const purchaseUrl = available && settings.databaseCheckout === "whatsapp" && whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi Computechs, I'd like to ${onBackorder ? "pre-order" : "order"} ${product.name}${product.sku ? ` (${product.sku})` : ""}.`)}`
    : undefined;
  return {
    ...priceFields(price, Number(product.regular_price), settings.databaseCurrency),
    id: localId(id), source: "database", purchaseUrl,
    name: product.name, slug: product.slug || String(id), sku: product.sku || "",
    permalink: "", description: product.description || "", shortDescription: stripHtml(product.short_description || ""),
    images, image: images[0] ?? null,
    categories: product.categories.map((item) => term(item.name, item.slug)),
    brands: product.brands || [], attributes: [],
    featured: product.featured, visibility: product.catalog_visibility,
    isInStock: available, onBackorder, stockText: "",
    lowStockRemaining: product.manage_stock ? product.stock_quantity : null,
    isPurchasable: false, hasOptions: false, type: "simple",
    reviewCount: 0, averageRating: 0, addToCart: unavailableCart,
  };
}

export const getAlternativeCatalog = cache(async (fresh = false): Promise<CatalogEntry[] | null> => {
  const settings = await getRuntimeStoreControlSettings();
  if (settings.primarySource === "woocommerce") return null;
  if (settings.primarySource === "database") {
    const entries = await (fresh ? readLocalCatalog() : cachedLocalCatalog());
    return entries.map(({ id, product }) => mapLocalProduct(id, product, settings));
  }
  const products: CatalogEntry[] = [];
  let cursor: string | null = null;
  do {
    const page = await readShopifyPage(settings, cursor, fresh);
    products.push(...page.nodes.map(mapShopifyProduct));
    const next: string | null = page.pageInfo.endCursor;
    if (!page.pageInfo.hasNextPage) break;
    if (!next || next === cursor) throw new Error("Shopify did not return the next catalog cursor.");
    cursor = next;
  } while (cursor);
  return products;
});

function matchesTerms(terms: StoreTerm[], filter?: string | number) {
  const values = filter === undefined ? [] : String(filter).toLowerCase().split(",").filter(Boolean);
  return !values.length || terms.some(({ id, slug }) => values.includes(String(id)) || values.includes(slug.toLowerCase()));
}

export function listProviderProducts(entries: CatalogEntry[], params: ProductListParams) {
  const term = params.search?.trim().toLowerCase();
  const direct = Boolean(params.slug || params.include?.length);
  const filtered = entries.filter((product) => {
    if (!direct && (product.visibility === "hidden" || (term ? product.visibility === "catalog" : product.visibility === "search"))) return false;
    if (params.slug && product.slug !== params.slug) return false;
    if (params.include?.length && !params.include.includes(product.id)) return false;
    if (term && ![product.name, product.sku, product.shortDescription, ...product.brands.map((brand) => brand.name)].some((value) => value.toLowerCase().includes(term))) return false;
    if (!matchesTerms(product.categories, params.category) || !matchesTerms(product.brands, params.brand)) return false;
    if (params.onSale !== undefined && product.onSale !== params.onSale) return false;
    if (params.featured !== undefined && Boolean(product.featured) !== params.featured) return false;
    if (params.type && product.type !== params.type) return false;
    if (params.stockStatus && (product.onBackorder ? "onbackorder" : product.isInStock ? "instock" : "outofstock") !== params.stockStatus) return false;
    const price = Math.round(product.price * 10 ** product.currencyMinorUnit);
    return !(params.minPrice && price < Number(params.minPrice)) && !(params.maxPrice && price > Number(params.maxPrice));
  });
  if (params.orderby === "title" || params.orderby === "price") {
    const direction = params.order === "asc" ? 1 : -1;
    filtered.sort((a, b) => direction * (params.orderby === "price" ? a.price - b.price : a.name.localeCompare(b.name)));
  } else if (params.orderby === "date" && params.order === "asc") {
    filtered.reverse();
  }
  const limit = Math.max(1, params.perPage || 12);
  const offset = Math.max(0, (params.page || 1) - 1) * limit;
  return { products: filtered.slice(offset, offset + limit), total: filtered.length, totalPages: Math.max(1, Math.ceil(filtered.length / limit)) };
}

export function providerTerms(entries: CatalogEntry[], field: "brands" | "categories") {
  const terms = new Map<number, StoreTerm & { count: number }>();
  for (const item of entries) {
    if (item.visibility === "hidden" || item.visibility === "search") continue;
    for (const value of item[field]) terms.set(value.id, { ...value, count: (terms.get(value.id)?.count || 0) + 1 });
  }
  return [...terms.values()].map((value) => ({ ...value, parent: 0, description: "", image: null, review_count: 0, permalink: "" }));
}
