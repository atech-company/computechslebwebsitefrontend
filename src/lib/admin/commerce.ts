import "server-only";

import { getRuntimeStoreControlSettings, getStoreControlSettings, type CommerceSource } from "@/lib/admin/store-control";
import { deleteDatabaseProduct, deleteShopifyProduct, findProviderProductBySku, getDatabaseCategories, getDatabaseProducts, getShopifyCollections, getShopifyProducts, saveDatabaseProduct, saveShopifyProduct, updateDatabaseStock, updateShopifyStock } from "@/lib/admin/catalog-providers";
import { restFetch, restFetchWithHeaders } from "@/lib/woocommerce/server-rest";
import { WooCommerceError } from "@/lib/woocommerce/errors";
import { ADMIN_PRODUCT_PAGE_SIZE, matchesProductSearch, paginateAdminProducts, readCatalogCount, type AdminProductPage } from "@/lib/admin/product-pagination";

export type AdminOrderAddress = { first_name?: string; last_name?: string; company?: string; address_1?: string; address_2?: string; city?: string; state?: string; postcode?: string; country?: string; phone?: string };
export type AdminOrder = { id: number; number: string; status: string; date_created: string; total: string; currency: string; billing: AdminOrderAddress & { first_name: string; last_name: string; email: string }; shipping?: AdminOrderAddress; customer_id?: number; customer_note?: string; date_paid?: string | null; payment_method_title?: string; shipping_total?: string; discount_total?: string; total_tax?: string; fee_lines?: Array<{ name: string; total?: string }>; refunds?: Array<{ total?: string }>; line_items: Array<{ id?: number; product_id?: number; variation_id?: number; name: string; quantity: number; subtotal?: string; total?: string }> };
export type CommerceId = number | string;
export type AdminProductImage = { id?: CommerceId; src: string; name?: string; alt?: string };
export type AdminProductCategory = { id: CommerceId; name: string; slug: string; count?: number };
export type AdminProduct = {
  id: CommerceId;
  name: string;
  slug?: string;
  permalink?: string;
  status: "draft" | "pending" | "private" | "publish";
  featured: boolean;
  catalog_visibility: "visible" | "catalog" | "search" | "hidden";
  sku: string;
  description?: string;
  short_description?: string;
  price: string;
  regular_price: string;
  sale_price?: string;
  stock_status: "instock" | "outofstock" | "onbackorder";
  backorders?: "no" | "notify" | "yes";
  stock_quantity: number | null;
  manage_stock: boolean;
  weight?: string;
  dimensions?: { length?: string; width?: string; height?: string };
  purchase_note?: string;
  categories: Array<{ id: CommerceId; name: string; slug: string }>;
  brands?: Array<{ id: number; name: string; slug: string }>;
  tags: Array<{ id?: number; name: string; slug?: string }>;
  images: AdminProductImage[];
  sync_warnings?: string[];
};
export type AdminCustomer = { id: number; email: string; first_name: string; last_name: string; date_created: string; orders_count: number; total_spent: string; role?: string; billing?: AdminOrderAddress & { email?: string }; shipping?: AdminOrderAddress };
export type AdminCoupon = { id: number; code: string; amount: string; discount_type: string; description: string; date_expires: string | null; usage_count: number };
export type ProductInput = {
  name: string;
  status: "draft" | "pending" | "private" | "publish";
  featured: boolean;
  catalog_visibility: "visible" | "catalog" | "search" | "hidden";
  description?: string;
  short_description?: string;
  sku?: string;
  regular_price: string;
  sale_price?: string;
  manage_stock: boolean;
  stock_quantity?: number | null;
  stock_status: "instock" | "outofstock" | "onbackorder";
  backorders?: "no" | "notify" | "yes";
  weight?: string;
  dimensions?: { length?: string; width?: string; height?: string };
  purchase_note?: string;
  categories: Array<{ id: CommerceId }>;
  brands?: Array<{ id: number }>;
  tags: Array<{ name: string }>;
  images: AdminProductImage[];
};

export async function getAdminOrders(page = 1) {
  return restFetch<AdminOrder[]>(`/orders?per_page=20&page=${page}&orderby=date&order=desc`);
}

export type AdminSalesSnapshot = { totalSales: number; totalOrders: number; source: "today" | "latest-page" };

function beirutDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Beirut", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export async function getAdminSalesToday(): Promise<AdminSalesSnapshot> {
  const day = beirutDay();
  try {
    const report = await restFetch<Array<{ total_sales?: string; total_orders?: number }> | { total_sales?: string; total_orders?: number }>(`/reports/sales?date_min=${day}&date_max=${day}`);
    const row = Array.isArray(report) ? report[0] : report;
    return { totalSales: Number(row?.total_sales || 0), totalOrders: Number(row?.total_orders || 0), source: "today" };
  } catch {
    const orders = await getAdminOrders();
    const paid = orders.filter((item) => ["processing", "completed"].includes(item.status));
    return {
      totalSales: paid.reduce((sum, item) => sum + Number(item.total || 0), 0),
      totalOrders: paid.length,
      source: "latest-page",
    };
  }
}

export async function getAdminProducts(page = 1) {
  const source = (await getRuntimeStoreControlSettings()).primarySource;
  if (source === "shopify") return getShopifyProducts();
  if (source === "database") return getDatabaseProducts();
  return restFetch<AdminProduct[]>(`/products?per_page=30&page=${page}&orderby=modified&order=desc`);
}

export async function getAdminProductPage(page = 1, query = ""): Promise<AdminProductPage> {
  const source = (await getRuntimeStoreControlSettings()).primarySource;
  if (source !== "woocommerce") {
    const products = source === "shopify" ? await getShopifyProducts() : await getDatabaseProducts();
    return paginateAdminProducts(products.filter((item) => matchesProductSearch(item, query)), page);
  }
  const params = new URLSearchParams({ per_page: String(ADMIN_PRODUCT_PAGE_SIZE), page: String(page), orderby: "modified", order: "desc" });
  if (query.trim()) params.set("search", query.trim());
  try {
    const { data: products, headers } = await restFetchWithHeaders<AdminProduct[]>(`/products?${params}`);
    const total = readCatalogCount(headers.get("x-wp-total"));
    const count = readCatalogCount(headers.get("x-wp-totalpages"));
    const totalPages = count !== null ? Math.max(1, count) : total !== null ? Math.max(1, Math.ceil(total / ADMIN_PRODUCT_PAGE_SIZE)) : null;
    if (page > 1 && products.length === 0) return getAdminProductPage(totalPages !== null && totalPages < page ? totalPages : 1, query);
    return { products, page, total, totalPages, hasNext: totalPages !== null ? page < totalPages : products.length === ADMIN_PRODUCT_PAGE_SIZE };
  } catch (error) {
    if (page > 1 && error instanceof WooCommerceError && /invalid_page|invalid_page_number/.test(error.code || "")) {
      return getAdminProductPage(1, query);
    }
    throw error;
  }
}

export async function getAdminProductCategories() {
  const source = (await getRuntimeStoreControlSettings()).primarySource;
  if (source === "shopify") return getShopifyCollections();
  if (source === "database") return getDatabaseCategories();
  return restFetch<AdminProductCategory[]>("/products/categories?per_page=100&orderby=name&order=asc&hide_empty=false");
}

export async function updateAdminProductStock(id: CommerceId, stockQuantity: number | null, stockStatus: "instock" | "outofstock" | "onbackorder") {
  const source = (await getStoreControlSettings()).primarySource;
  if (source === "shopify") return updateShopifyStock(String(id), stockQuantity, stockStatus);
  if (source === "database") return updateDatabaseStock(Number(id), stockQuantity, stockStatus);
  const current = await restFetch<Pick<AdminProduct, "backorders">>(`/products/${id}?_fields=backorders`);
  const backorders = stockStatus === "onbackorder" ? "notify" : stockStatus === "outofstock" ? "no" : current.backorders || "no";
  return restFetch<AdminProduct>(`/products/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manage_stock: stockQuantity !== null, stock_quantity: stockQuantity, stock_status: stockStatus, backorders }) });
}

export async function updateAdminOrderStatus(id: number, status: string) {
  return restFetch<AdminOrder>(`/orders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
}

async function saveProductTo(provider: CommerceSource, input: ProductInput, id?: CommerceId) {
  if (provider === "shopify") return saveShopifyProduct(input, id ? String(id) : undefined);
  if (provider === "database") return saveDatabaseProduct(input, typeof id === "number" ? id : undefined);
  return restFetch<AdminProduct>(id ? `/products/${id}` : "/products", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
}

export async function saveAdminProduct(input: ProductInput, id?: CommerceId) {
  const settings = await getStoreControlSettings();
  const saved = await saveProductTo(settings.primarySource, input, id);
  if (!settings.syncOnSave || settings.writeTargets.length < 2) return saved;
  const warnings: string[] = [];
  for (const target of settings.writeTargets.filter((provider) => provider !== settings.primarySource)) {
    try {
      const existing = input.sku ? await findProviderProductBySku(target, input.sku) : null;
      await saveProductTo(target, input, existing?.id);
    } catch (error) {
      warnings.push(`${target}: ${error instanceof Error ? error.message : "Synchronization failed"}`);
    }
  }
  return warnings.length ? { ...saved, sync_warnings: warnings } : saved;
}

export async function deleteAdminProduct(id: CommerceId, sourceOverride?: CommerceSource) {
  const source = sourceOverride ?? (await getStoreControlSettings()).primarySource;
  if (source === "shopify") return deleteShopifyProduct(String(id));
  if (source === "database") return deleteDatabaseProduct(Number(id));
  return restFetch<AdminProduct>(`/products/${id}?force=true`, { method: "DELETE" });
}

export async function getAdminCustomers() { return restFetch<AdminCustomer[]>("/customers?per_page=30&orderby=registered_date&order=desc"); }
export async function getAdminCoupons() { return restFetch<AdminCoupon[]>("/coupons?per_page=30&orderby=date&order=desc"); }
export async function saveAdminCoupon(input: { code: string; amount: string; discount_type: "percent" | "fixed_cart" | "fixed_product"; description?: string; date_expires?: string | null }, id?: number) { return restFetch<AdminCoupon>(id ? `/coupons/${id}` : "/coupons", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }); }
export async function deleteAdminCoupon(id: number) { return restFetch<AdminCoupon>(`/coupons/${id}?force=true`, { method: "DELETE" }); }
