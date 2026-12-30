import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  settings: vi.fn(),
  query: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/admin/db", () => ({
  ensureAdminSchema: vi.fn(),
  getAdminDb: () => ({ query: mocks.query }),
}));
vi.mock("@/lib/admin/store-control", () => ({ getRuntimeStoreControlSettings: mocks.settings }));

import { getAlternativeCatalog, listProviderProducts, providerTerms } from "./storefront-catalog";

const settings = {
  primarySource: "shopify",
  shopifyDomain: "example.myshopify.com",
  shopifyApiVersion: "2026-07",
  shopifyStorefrontAccessToken: "test-token",
  cacheSeconds: 60,
  databaseCurrency: "JPY",
  databaseCheckout: "disabled",
};

function shopifyPage(id: number, title: string, endCursor: string | null) {
  return Response.json({ data: { products: {
    pageInfo: { hasNextPage: Boolean(endCursor), endCursor },
    nodes: [{
      id: `gid://shopify/Product/${id}`, title, handle: `item-${id}`, vendor: "Acme",
      description: "Details", descriptionHtml: "<p>Details</p>", availableForSale: true,
      onlineStoreUrl: `https://example.myshopify.com/products/item-${id}`,
      images: { nodes: [{ id: null, url: "https://cdn.shopify.com/test.png", altText: "Photo" }] },
      collections: { nodes: [{ id: "gid://shopify/Collection/123", title: "Monitors", handle: "monitors" }] },
      selectedOrFirstAvailableVariant: {
        sku: title, price: { amount: title === "Budget" ? "99.00" : "129.00", currencyCode: "USD" },
        compareAtPrice: { amount: "159.00", currencyCode: "USD" },
        currentlyNotInStock: title === "Budget",
      },
    }],
  } } });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.settings.mockResolvedValue(settings);
});
afterEach(() => vi.unstubAllGlobals());

describe("storefront source selection", () => {
  it("leaves WooCommerce on the existing catalog path", async () => {
    mocks.settings.mockResolvedValue({ ...settings, primarySource: "woocommerce" });
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await getAlternativeCatalog()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("reads all Shopify pages and filters their products without WooCommerce IDs", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(shopifyPage(10, "Premium", "page-two"))
      .mockResolvedValueOnce(shopifyPage(11, "Budget", null));
    vi.stubGlobal("fetch", fetch);
    const catalog = (await getAlternativeCatalog())!;
    expect(fetch).toHaveBeenCalledTimes(2);
    const [, options] = fetch.mock.calls[1];
    expect(JSON.parse(options.body).variables.after).toBe("page-two");
    expect(options.redirect).toBe("error");
    expect(providerTerms(catalog, "categories")).toMatchObject([{ slug: "monitors", count: 2 }]);
    const result = listProviderProducts(catalog, { brand: "acme", category: "monitors", orderby: "price", order: "asc", perPage: 1, onSale: true });
    expect(result).toMatchObject({
      total: 2, totalPages: 2,
      products: [{ id: 1_000_000_000_000_011, name: "Budget", formattedPrice: "$99.00", purchaseUrl: "https://example.myshopify.com/products/item-11", isPurchasable: false, onBackorder: true }],
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("never sends the Shopify token to a different domain", async () => {
    mocks.settings.mockResolvedValue({ ...settings, shopifyDomain: "evil.example" });
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(getAlternativeCatalog()).rejects.toThrow("myshopify.com");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reads published local products, applies visibility, and keeps catalog-only products out of checkout", async () => {
    mocks.settings.mockResolvedValue({ ...settings, primarySource: "database" });
    const item = { name: "Desk", slug: "desk", regular_price: "1500", stock_status: "instock", images: [], categories: [], catalog_visibility: "visible" };
    mocks.query.mockResolvedValue([[{ id: 1, product_json: item }, { id: 2, product_json: { ...item, slug: "hidden", catalog_visibility: "hidden" } }]]);
    const catalog = (await getAlternativeCatalog())!;
    expect(mocks.query).toHaveBeenCalledWith(expect.stringContaining("WHERE status = 'publish'"));
    expect(listProviderProducts(catalog, {})).toMatchObject({ total: 1, products: [{ id: 2_000_000_000_000_001, currencyCode: "JPY", currencyMinorUnit: 0, isPurchasable: false }] });
    expect(catalog[0].purchaseUrl).toBeUndefined();
  });

  it("offers a zero-stock database product only when backorders are enabled", async () => {
    mocks.settings.mockResolvedValue({ ...settings, primarySource: "database", databaseCheckout: "whatsapp" });
    const item = { name: "Laptop", slug: "laptop", regular_price: "500", stock_status: "onbackorder", stock_quantity: 0, manage_stock: true, backorders: "notify", images: [], categories: [], catalog_visibility: "visible" };
    mocks.query.mockResolvedValue([[{ id: 1, product_json: item }, { id: 2, product_json: { ...item, slug: "sold-out", stock_status: "outofstock", backorders: "no" } }]]);
    const catalog = (await getAlternativeCatalog())!;
    expect(catalog[0]).toMatchObject({ onBackorder: true, isInStock: true });
    expect(catalog[1]).toMatchObject({ onBackorder: false, isInStock: false });
  });
});
