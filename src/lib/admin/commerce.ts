import "server-only";

import { restFetch } from "@/lib/woocommerce/server-rest";

export type AdminOrder = { id: number; number: string; status: string; date_created: string; total: string; currency: string; billing: { first_name: string; last_name: string; email: string; phone?: string }; line_items: Array<{ name: string; quantity: number; total?: string }> };
export type AdminProduct = { id: number; name: string; slug?: string; sku: string; description?: string; short_description?: string; price: string; regular_price: string; sale_price?: string; stock_status: string; stock_quantity: number | null; manage_stock: boolean; images: Array<{ src: string }> };
export type AdminCustomer = { id: number; email: string; first_name: string; last_name: string; date_created: string; orders_count: number; total_spent: string };
export type AdminCoupon = { id: number; code: string; amount: string; discount_type: string; description: string; date_expires: string | null; usage_count: number };
export type ProductInput = { name: string; description?: string; sku?: string; regular_price: string; sale_price?: string; stock_quantity?: number | null; stock_status: "instock" | "outofstock" | "onbackorder" };

export async function getAdminOrders(page = 1) {
  return restFetch<AdminOrder[]>(`/orders?per_page=20&page=${page}&orderby=date&order=desc`);
}

export async function getAdminProducts(page = 1) {
  return restFetch<AdminProduct[]>(`/products?per_page=30&page=${page}&orderby=modified&order=desc`);
}

export async function updateAdminProductStock(id: number, stockQuantity: number | null, stockStatus: "instock" | "outofstock" | "onbackorder") {
  return restFetch<AdminProduct>(`/products/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manage_stock: stockQuantity !== null, stock_quantity: stockQuantity, stock_status: stockStatus }) });
}

export async function updateAdminOrderStatus(id: number, status: string) {
  return restFetch<AdminOrder>(`/orders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
}

export async function saveAdminProduct(input: ProductInput, id?: number) {
  return restFetch<AdminProduct>(id ? `/products/${id}` : "/products", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...input, manage_stock: input.stock_quantity !== undefined && input.stock_quantity !== null }) });
}

export async function deleteAdminProduct(id: number) {
  return restFetch<AdminProduct>(`/products/${id}?force=true`, { method: "DELETE" });
}

export async function getAdminCustomers() { return restFetch<AdminCustomer[]>("/customers?per_page=30&orderby=registered_date&order=desc"); }
export async function getAdminCoupons() { return restFetch<AdminCoupon[]>("/coupons?per_page=30&orderby=date&order=desc"); }
export async function saveAdminCoupon(input: { code: string; amount: string; discount_type: "percent" | "fixed_cart" | "fixed_product"; description?: string; date_expires?: string | null }, id?: number) { return restFetch<AdminCoupon>(id ? `/coupons/${id}` : "/coupons", { method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }); }
export async function deleteAdminCoupon(id: number) { return restFetch<AdminCoupon>(`/coupons/${id}?force=true`, { method: "DELETE" }); }
