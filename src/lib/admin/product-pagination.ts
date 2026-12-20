import type { AdminProduct } from "@/lib/admin/commerce";

export const ADMIN_PRODUCT_PAGE_SIZE = 15;
export type AdminProductPage = {
  products: AdminProduct[];
  page: number;
  total: number | null;
  totalPages: number | null;
  hasNext: boolean;
};

export function paginateAdminProducts(products: AdminProduct[], requestedPage: number): AdminProductPage {
  const total = products.length;
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PRODUCT_PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  return { products: products.slice((page - 1) * ADMIN_PRODUCT_PAGE_SIZE, page * ADMIN_PRODUCT_PAGE_SIZE), page, total, totalPages, hasNext: page < totalPages };
}

export function readCatalogCount(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

export function matchesProductSearch(product: AdminProduct, query: string): boolean {
  return [product.name, product.sku, ...(product.brands?.map((brand) => brand.name) || []), ...(product.categories?.map((category) => category.name) || [])].join(" ").toLowerCase().includes(query.trim().toLowerCase());
}
