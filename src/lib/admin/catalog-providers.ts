import "server-only";

import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getAdminDb, ensureAdminSchema } from "@/lib/admin/db";
import { getStoreControlSettings, type CommerceSource, type StoreControlSettings } from "@/lib/admin/store-control";
import type { AdminProduct, AdminProductCategory, ProductInput } from "@/lib/admin/commerce";
import { restFetch } from "@/lib/woocommerce/server-rest";

type ShopifyGraphqlResponse<T> = { data?: T; errors?: Array<{ message?: string }> };
type ShopifyProductNode = {
  id: string;
  title: string;
  handle: string;
  status: "ACTIVE" | "ARCHIVED" | "DRAFT";
  descriptionHtml: string;
  tags: string[];
  onlineStoreUrl?: string | null;
  collections: { nodes: Array<{ id: string; title: string; handle: string }> };
  media: { nodes: Array<{ id: string; alt?: string | null; image?: { url: string } | null }> };
  variants: { nodes: Array<{ id: string; sku?: string | null; price: string; compareAtPrice?: string | null; inventoryQuantity?: number | null; inventoryPolicy: "CONTINUE" | "DENY"; inventoryItem?: { id: string } | null }> };
};

const shopifyProductFields = `
  id title handle status descriptionHtml tags onlineStoreUrl
  collections(first: 20) { nodes { id title handle } }
  media(first: 30) { nodes { id alt ... on MediaImage { image { url } } } }
  variants(first: 1) { nodes { id sku price compareAtPrice inventoryQuantity inventoryPolicy inventoryItem { id } } }
`;

function normalizeShopifyProduct(product: ShopifyProductNode): AdminProduct {
  const variant = product.variants.nodes[0];
  const price = variant?.price || "0.00";
  const compareAt = variant?.compareAtPrice || "";
  const onSale = Boolean(compareAt && Number(compareAt) > Number(price));
  const quantity = variant?.inventoryQuantity ?? null;
  return {
    id: product.id,
    name: product.title,
    slug: product.handle,
    permalink: product.onlineStoreUrl || undefined,
    status: product.status === "ACTIVE" ? "publish" : product.status === "ARCHIVED" ? "private" : "draft",
    featured: false,
    catalog_visibility: "visible",
    sku: variant?.sku || "",
    description: product.descriptionHtml || "",
    short_description: "",
    price,
    regular_price: onSale ? compareAt : price,
    sale_price: onSale ? price : "",
    stock_status: quantity === null || quantity > 0 ? "instock" : variant?.inventoryPolicy === "CONTINUE" ? "onbackorder" : "outofstock",
    backorders: variant?.inventoryPolicy === "CONTINUE" ? "notify" : "no",
    stock_quantity: quantity,
    manage_stock: quantity !== null,
    weight: "",
    dimensions: { length: "", width: "", height: "" },
    purchase_note: "",
    categories: product.collections.nodes.map((collection) => ({ id: collection.id, name: collection.title, slug: collection.handle })),
    tags: product.tags.map((name) => ({ name })),
    images: product.media.nodes.flatMap((media) => media.image?.url ? [{ id: media.id, src: media.image.url, alt: media.alt || product.title }] : []),
  };
}

async function shopifyGraphql<T>(query: string, variables: Record<string, unknown> = {}, override?: StoreControlSettings): Promise<T> {
  const settings = override || await getStoreControlSettings();
  if (!settings.shopifyDomain || !settings.shopifyAdminAccessToken) throw new Error("Shopify Admin API is not configured in Settings.");
  const response = await fetch(`https://${settings.shopifyDomain}/admin/api/${settings.shopifyApiVersion}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": settings.shopifyAdminAccessToken },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const payload = await response.json().catch(() => null) as ShopifyGraphqlResponse<T> | null;
  if (!response.ok || payload?.errors?.length || !payload?.data) throw new Error(payload?.errors?.[0]?.message || `Shopify Admin API returned ${response.status}.`);
  return payload.data;
}

export async function getShopifyProducts(): Promise<AdminProduct[]> {
  const query = `query AdminProducts($first: Int!) { products(first: $first, sortKey: UPDATED_AT, reverse: true) { nodes { ${shopifyProductFields} } } }`;
  const data = await shopifyGraphql<{ products: { nodes: ShopifyProductNode[] } }>(query, { first: 30 });
  return data.products.nodes.map(normalizeShopifyProduct);
}

export async function getShopifyProduct(id: string): Promise<AdminProduct | null> {
  const query = `query AdminProduct($id: ID!) { product(id: $id) { ${shopifyProductFields} } }`;
  const data = await shopifyGraphql<{ product: ShopifyProductNode | null }>(query, { id });
  return data.product ? normalizeShopifyProduct(data.product) : null;
}

export async function findShopifyProductBySku(sku: string): Promise<AdminProduct | null> {
  if (!sku) return null;
  const query = `query AdminProductBySku($query: String!) { products(first: 1, query: $query) { nodes { ${shopifyProductFields} } } }`;
  const data = await shopifyGraphql<{ products: { nodes: ShopifyProductNode[] } }>(query, { query: `sku:${sku}` });
  return data.products.nodes[0] ? normalizeShopifyProduct(data.products.nodes[0]) : null;
}

export async function saveShopifyProduct(input: ProductInput, id?: string): Promise<AdminProduct> {
  let variantId: string | undefined;
  if (id) {
    const current = await getShopifyProduct(id);
    if (!current) throw new Error("Shopify product not found.");
    const data = await shopifyGraphql<{ product: { variants: { nodes: Array<{ id: string }> } } | null }>("query ProductVariantId($id: ID!) { product(id: $id) { variants(first: 1) { nodes { id } } } }", { id });
    variantId = data.product?.variants.nodes[0]?.id;
  }
  const mutation = `mutation SaveProduct($identifier: ProductSetIdentifiers, $input: ProductSetInput!, $synchronous: Boolean!) { productSet(identifier: $identifier, input: $input, synchronous: $synchronous) { product { id title status } userErrors { field message } } }`;
  const variables = {
    identifier: id ? { id } : null,
    synchronous: true,
    input: {
      title: input.name,
      descriptionHtml: input.description || "",
      status: input.status === "publish" ? "ACTIVE" : input.status === "private" ? "ARCHIVED" : "DRAFT",
      tags: input.tags.map((tag) => tag.name),
      productOptions: [{ name: "Title", values: [{ name: "Default Title" }] }],
      variants: [{ ...(variantId ? { id: variantId } : {}), optionValues: [{ optionName: "Title", name: "Default Title" }], price: input.sale_price || input.regular_price, compareAtPrice: input.sale_price ? input.regular_price : null, sku: input.sku || null, inventoryPolicy: (input.backorders && input.backorders !== "no") || input.stock_status === "onbackorder" ? "CONTINUE" : "DENY" }],
      files: input.images.map((image) => ({ originalSource: image.src, alt: image.alt || input.name, contentType: "IMAGE" })),
    },
  };
  const data = await shopifyGraphql<{ productSet: { product?: { id: string }; userErrors: Array<{ field?: string[]; message: string }> } }>(mutation, variables);
  if (data.productSet.userErrors.length || !data.productSet.product?.id) throw new Error(data.productSet.userErrors[0]?.message || "Shopify did not save the product.");
  const saved = await getShopifyProduct(data.productSet.product.id);
  if (!saved) throw new Error("Shopify saved the product but it could not be reloaded.");
  return saved;
}

export async function deleteShopifyProduct(id: string): Promise<AdminProduct> {
  const current = await getShopifyProduct(id);
  if (!current) throw new Error("Shopify product not found.");
  const mutation = `mutation DeleteProduct($input: ProductDeleteInput!) { productDelete(input: $input) { deletedProductId userErrors { field message } } }`;
  const data = await shopifyGraphql<{ productDelete: { deletedProductId?: string; userErrors: Array<{ message: string }> } }>(mutation, { input: { id } });
  if (data.productDelete.userErrors.length || !data.productDelete.deletedProductId) throw new Error(data.productDelete.userErrors[0]?.message || "Shopify did not delete the product.");
  return current;
}

export async function updateShopifyStock(id: string, stockQuantity: number | null, stockStatus: AdminProduct["stock_status"]): Promise<AdminProduct> {
  const productQuery = `query ProductInventory($id: ID!) { product(id: $id) { variants(first: 1) { nodes { id inventoryPolicy inventoryItem { id } } } } locations(first: 1, query: "active:true") { nodes { id } } }`;
  const inventory = await shopifyGraphql<{ product: { variants: { nodes: Array<{ id: string; inventoryPolicy: "CONTINUE" | "DENY"; inventoryItem?: { id: string } }> } } | null; locations: { nodes: Array<{ id: string }> } }>(productQuery, { id });
  const variant = inventory.product?.variants.nodes[0];
  const inventoryItemId = variant?.inventoryItem?.id;
  const locationId = inventory.locations.nodes[0]?.id;
  if (!variant?.id || !inventoryItemId || !locationId) throw new Error("Shopify inventory requires an active location and inventory item.");
  if (stockStatus !== "instock") {
    const inventoryPolicy = stockStatus === "onbackorder" ? "CONTINUE" : "DENY";
    if (variant.inventoryPolicy !== inventoryPolicy) {
      const policyMutation = `mutation SetInventoryPolicy($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { field message } } }`;
      const policy = await shopifyGraphql<{ productVariantsBulkUpdate: { userErrors: Array<{ message: string }> } }>(policyMutation, { productId: id, variants: [{ id: variant.id, inventoryPolicy }] });
      if (policy.productVariantsBulkUpdate.userErrors.length) throw new Error(policy.productVariantsBulkUpdate.userErrors[0].message);
    }
  }
  const mutation = `mutation SetInventory($input: InventorySetQuantitiesInput!) { inventorySetQuantities(input: $input) { inventoryAdjustmentGroup { createdAt } userErrors { field message } } }`;
  const data = await shopifyGraphql<{ inventorySetQuantities: { userErrors: Array<{ message: string }> } }>(mutation, { input: { name: "available", reason: "correction", ignoreCompareQuantity: true, quantities: [{ inventoryItemId, locationId, quantity: stockQuantity ?? (stockStatus === "outofstock" ? 0 : 1) }] } });
  if (data.inventorySetQuantities.userErrors.length) throw new Error(data.inventorySetQuantities.userErrors[0].message);
  const saved = await getShopifyProduct(id);
  if (!saved) throw new Error("Shopify inventory updated but the product could not be reloaded.");
  return saved;
}

export async function getShopifyCollections(): Promise<AdminProductCategory[]> {
  const data = await shopifyGraphql<{ collections: { nodes: Array<{ id: string; title: string; handle: string; productsCount?: { count: number } }> } }>("query AdminCollections($first: Int!) { collections(first: $first, sortKey: TITLE) { nodes { id title handle productsCount { count } } } }", { first: 100 });
  return data.collections.nodes.map((collection) => ({ id: collection.id, name: collection.title, slug: collection.handle, count: collection.productsCount?.count || 0 }));
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 180) || `product-${Date.now()}`;
}

type DbProductRow = RowDataPacket & { id: number; product_json: unknown };
function parseDbProduct(row: DbProductRow): AdminProduct {
  const body = typeof row.product_json === "string" ? JSON.parse(row.product_json) as AdminProduct : row.product_json as AdminProduct;
  return { ...body, id: Number(row.id) };
}

export async function getDatabaseProducts(): Promise<AdminProduct[]> {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().query<DbProductRow[]>("SELECT id, product_json FROM admin_catalog_products ORDER BY updated_at DESC LIMIT 100");
  return rows.map(parseDbProduct);
}

export async function getDatabaseProduct(id: number): Promise<AdminProduct | null> {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<DbProductRow[]>("SELECT id, product_json FROM admin_catalog_products WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? parseDbProduct(rows[0]) : null;
}

export async function findDatabaseProductBySku(sku: string): Promise<AdminProduct | null> {
  if (!sku) return null;
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<DbProductRow[]>("SELECT id, product_json FROM admin_catalog_products WHERE sku = ? LIMIT 1", [sku]);
  return rows[0] ? parseDbProduct(rows[0]) : null;
}

export async function saveDatabaseProduct(input: ProductInput, id?: number): Promise<AdminProduct> {
  await ensureAdminSchema();
  const existing = id ? await getDatabaseProduct(id) : null;
  const slug = existing?.slug || slugify(input.name);
  const product: AdminProduct = {
    id: id || 0,
    name: input.name,
    slug,
    status: input.status,
    featured: input.featured,
    catalog_visibility: input.catalog_visibility,
    sku: input.sku || "",
    description: input.description || "",
    short_description: input.short_description || "",
    price: input.sale_price || input.regular_price,
    regular_price: input.regular_price,
    sale_price: input.sale_price || "",
    stock_status: input.stock_status,
    backorders: input.backorders || (input.stock_status === "onbackorder" ? "notify" : "no"),
    stock_quantity: input.stock_quantity ?? null,
    manage_stock: input.manage_stock,
    weight: input.weight || "",
    dimensions: input.dimensions || { length: "", width: "", height: "" },
    purchase_note: input.purchase_note || "",
    categories: input.categories.map((category) => ({ id: category.id, name: String(category.id), slug: String(category.id) })),
    tags: input.tags.map((tag) => ({ name: tag.name })),
    images: input.images,
  };
  const values = [slug, product.name, product.sku || null, product.status, product.regular_price, product.sale_price || null, product.stock_quantity, product.stock_status, JSON.stringify(product)];
  if (id) {
    await getAdminDb().execute("UPDATE admin_catalog_products SET slug=?, name=?, sku=?, status=?, regular_price=?, sale_price=?, stock_quantity=?, stock_status=?, product_json=? WHERE id=?", [...values, id]);
    return { ...product, id };
  }
  const [result] = await getAdminDb().execute<ResultSetHeader>("INSERT INTO admin_catalog_products (slug,name,sku,status,regular_price,sale_price,stock_quantity,stock_status,product_json) VALUES (?,?,?,?,?,?,?,?,?)", values);
  const created = { ...product, id: Number(result.insertId), permalink: `${getServerEnvSiteUrl()}/en/product/${slug}` };
  await getAdminDb().execute("UPDATE admin_catalog_products SET product_json=? WHERE id=?", [JSON.stringify(created), result.insertId]);
  return created;
}

function getServerEnvSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";
}

export async function deleteDatabaseProduct(id: number): Promise<AdminProduct> {
  const current = await getDatabaseProduct(id);
  if (!current) throw new Error("Database product not found.");
  await getAdminDb().execute("DELETE FROM admin_catalog_products WHERE id = ?", [id]);
  return current;
}

export async function updateDatabaseStock(id: number, stockQuantity: number | null, stockStatus: AdminProduct["stock_status"]) {
  const current = await getDatabaseProduct(id);
  if (!current) throw new Error("Database product not found.");
  const backorders = stockStatus === "onbackorder" ? "notify" : stockStatus === "outofstock" ? "no" : current.backorders || "no";
  const updated = { ...current, stock_quantity: stockQuantity, stock_status: stockStatus, backorders, manage_stock: stockQuantity !== null };
  await getAdminDb().execute("UPDATE admin_catalog_products SET stock_quantity=?, stock_status=?, product_json=? WHERE id=?", [stockQuantity, stockStatus, JSON.stringify(updated), id]);
  return updated;
}

export async function getDatabaseCategories(): Promise<AdminProductCategory[]> {
  const products = await getDatabaseProducts();
  const categories = new Map<string, AdminProductCategory>();
  for (const product of products) for (const category of product.categories || []) categories.set(String(category.id), { ...category, count: (categories.get(String(category.id))?.count || 0) + 1 });
  return [...categories.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function findProviderProductBySku(provider: CommerceSource, sku: string) {
  if (!sku) return null;
  if (provider === "shopify") return findShopifyProductBySku(sku);
  if (provider === "database") return findDatabaseProductBySku(sku);
  const products = await restFetch<AdminProduct[]>(`/products?sku=${encodeURIComponent(sku)}&per_page=1`);
  return products[0] || null;
}
