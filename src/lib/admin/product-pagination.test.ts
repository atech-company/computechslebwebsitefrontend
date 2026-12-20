import { describe, expect, it } from "vitest";
import type { AdminProduct } from "./commerce";
import { paginateAdminProducts, readCatalogCount, matchesProductSearch } from "./product-pagination";

const products = Array.from({ length: 47 }, (_, index) => ({
  id: index + 1, name: `Product ${index + 1}`, sku: `SKU-${index + 1}`,
  categories: [{ id: 1, name: "Laptops", slug: "laptops" }],
  brands: [{ id: 1, name: "Dell", slug: "dell" }],
} as AdminProduct));

describe("admin catalog pagination", () => {
  it("shows at most 15 products and reaches beyond the first 30", () => {
    expect(paginateAdminProducts(products, 1).products.map((item) => item.id)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(paginateAdminProducts(products, 3).products[0].id).toBe(31);
    expect(paginateAdminProducts(products, 4)).toMatchObject({ total: 47, totalPages: 4, hasNext: false, products: products.slice(45) });
  });
  it("clamps empty and out-of-range local pages", () => {
    expect(paginateAdminProducts([], 3)).toMatchObject({ page: 1, total: 0, totalPages: 1, hasNext: false });
    expect(paginateAdminProducts(products, 20).page).toBe(4);
  });
  it("accepts valid WooCommerce counts and rejects missing or invalid headers", () => {
    expect(readCatalogCount("47")).toBe(47);
    expect(readCatalogCount("0")).toBe(0);
    expect(readCatalogCount(null)).toBeNull();
    expect(readCatalogCount("invalid")).toBeNull();
  });
  it("matches existing local search fields", () => {
    expect(matchesProductSearch(products[0], "sku-1")).toBe(true);
    expect(matchesProductSearch(products[0], "Dell")).toBe(true);
    expect(matchesProductSearch(products[0], "Laptops")).toBe(true);
  });
});
