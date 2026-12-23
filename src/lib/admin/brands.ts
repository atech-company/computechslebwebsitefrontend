import "server-only";
import { revalidateTag } from "next/cache";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";
import type { AdminProduct, CommerceId } from "@/lib/admin/commerce";
import { restFetch } from "@/lib/woocommerce/server-rest";
import { WooCommerceError } from "@/lib/woocommerce/errors";

export type AdminBrand = {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
  image?: { id?: number; src?: string; alt?: string } | null;
};
export type BrandInput = { name: string; description: string; slug?: string; image?: { id: number } };
async function requireWooCommerce() {
  if ((await getRuntimeStoreControlSettings()).primarySource !== "woocommerce") {
    throw new WooCommerceError("Brands are currently managed through WooCommerce. Select WooCommerce as the primary catalog provider to use this workspace.", 409);
  }
}
export async function getAdminBrands() {
  await requireWooCommerce();
  const all: AdminBrand[] = [];
  for (let page = 1; ; page++) {
    const items = await restFetch<AdminBrand[]>(`/products/brands?per_page=100&page=${page}&hide_empty=false&orderby=name&order=asc`);
    all.push(...items);
    if (items.length < 100) return all;
  }
}
export async function saveAdminBrand(input: BrandInput, id?: number) {
  await requireWooCommerce();
  return restFetch<AdminBrand>(id ? `/products/brands/${id}` : "/products/brands", {
    method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
}
export async function searchBrandProducts(query: string) {
  await requireWooCommerce();
  return restFetch<AdminProduct[]>(`/products?per_page=30&search=${encodeURIComponent(query)}&orderby=title&order=asc`);
}
export async function assignProductBrands(productId: number, ids: number[]) {
  await requireWooCommerce();
  return restFetch<AdminProduct>(`/products/${productId}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ brands: ids.map((id) => ({ id })) }),
  });
}
export function invalidateBrandCatalog(productId?: CommerceId) {
  revalidateTag("brands", { expire: 0 });
  revalidateTag("products", { expire: 0 });
  if (productId !== undefined) revalidateTag(`product-${productId}`, { expire: 0 });
}
