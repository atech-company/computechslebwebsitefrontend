import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(), audit: vi.fn(), remove: vi.fn(), settings: vi.fn(),
  storefront: vi.fn(), alternative: vi.fn(), tag: vi.fn(), path: vi.fn(), brand: vi.fn(),
  categories: vi.fn(), brands: vi.fn(), productPage: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidateTag: mocks.tag, revalidatePath: mocks.path }));
vi.mock("@/lib/admin/auth", () => ({ getAdminSession: mocks.session, writeAudit: mocks.audit }));
vi.mock("@/lib/admin/brands", () => ({ invalidateBrandCatalog: mocks.brand, getAdminBrands: mocks.brands }));
vi.mock("@/lib/admin/commerce", () => ({
  deleteAdminProduct: mocks.remove, getAdminProductPage: mocks.productPage, getAdminProducts: vi.fn(),
  getAdminProductCategories: mocks.categories,
  saveAdminProduct: vi.fn(), updateAdminProductStock: vi.fn(),
}));
vi.mock("@/lib/admin/store-control", () => ({ getStoreControlSettings: mocks.settings }));
vi.mock("@/lib/woocommerce/store-client", () => ({ storeFetch: mocks.storefront }));
vi.mock("@/lib/admin/storefront-catalog", () => ({
  getAlternativeCatalog: mocks.alternative,
  providerProductId: (_source: string, id: number) => 2_000_000_000_000_000 + id,
}));
import { DELETE, GET } from "./route";

const request = () => new Request("https://computechsleb.com/api/admin/commerce/products", {
  method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: 42 }),
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue({ id: 1, role: "owner" });
  mocks.settings.mockResolvedValue({ primarySource: "woocommerce" });
  mocks.remove.mockResolvedValue({ id: 42, name: "Test product" });
  mocks.storefront.mockResolvedValue({ data: [] });
});

describe("product deletion visibility", () => {
  it("invalidates catalog caches and verifies the product is gone", async () => {
    const response = await DELETE(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ storefrontVerified: true, warnings: [] });
    expect(mocks.remove).toHaveBeenCalledWith(42, "woocommerce");
    expect(mocks.tag).toHaveBeenCalledWith("products", { expire: 0 });
    expect(mocks.tag).toHaveBeenCalledWith("categories", { expire: 0 });
    expect(mocks.storefront).toHaveBeenCalledWith(expect.objectContaining({ cache: "no-store", query: expect.objectContaining({ include: "42" }) }));
  });
  it("warns if the deleted ID is still present in the public catalog", async () => {
    mocks.storefront.mockResolvedValue({ data: [{ id: 42 }] });
    expect(await (await DELETE(request())).json()).toMatchObject({ storefrontVerified: false, warnings: [expect.stringContaining("still returns")] });
  });
  it("does not delete from a second provider by guessing product identity", async () => {
    mocks.settings.mockResolvedValue({ primarySource: "database" });
    mocks.alternative.mockResolvedValue([]);
    expect(await (await DELETE(request())).json()).toMatchObject({ storefrontVerified: true, warnings: [] });
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(42, "database");
    expect(mocks.storefront).not.toHaveBeenCalled();
  });
  it("reports verification failures without misreporting a completed deletion", async () => {
    mocks.storefront.mockRejectedValue(new Error("Timeout"));
    const response = await DELETE(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ storefrontVerified: false, warnings: [expect.stringContaining("could not be verified")] });
  });
  it("keeps deletion owner-only", async () => {
    mocks.session.mockResolvedValue({ id: 2, role: "manager" });
    expect((await DELETE(request())).status).toBe(403);
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});

describe("deferred product editor options", () => {
  const editorRequest = () => new Request("https://computechsleb.com/api/admin/commerce/products?editor=1");

  it("loads category and brand options only for the editor request", async () => {
    mocks.categories.mockResolvedValue([{ id: 3, name: "Laptops", slug: "laptops" }]);
    mocks.brands.mockResolvedValue([{ id: 7, name: "Dell", slug: "dell" }]);
    const response = await GET(editorRequest());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toMatchObject({ categories: [{ id: 3 }], brands: [{ id: 7 }] });
    expect(mocks.productPage).not.toHaveBeenCalled();
  });

  it("does not fetch editor options during product pagination", async () => {
    mocks.productPage.mockResolvedValue({ products: [], page: 1, total: 0, totalPages: 1, hasNext: false });
    const response = await GET(new Request("https://computechsleb.com/api/admin/commerce/products?page=1"));
    expect(response.status).toBe(200);
    expect(mocks.categories).not.toHaveBeenCalled();
    expect(mocks.brands).not.toHaveBeenCalled();
  });

  it("preserves category options if the provider has no brand management", async () => {
    mocks.categories.mockResolvedValue([{ id: 3, name: "Laptops" }]);
    mocks.brands.mockRejectedValue(new Error("Brands unavailable"));
    const response = await GET(editorRequest());
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.categories).toHaveLength(1);
    expect(data.brands).toBeUndefined();
  });

  it("requires an authorized session before loading options", async () => {
    mocks.session.mockResolvedValue(null);
    expect((await GET(editorRequest())).status).toBe(401);
    expect(mocks.categories).not.toHaveBeenCalled();
    mocks.session.mockResolvedValue({ id: 2, role: "fulfillment" });
    expect((await GET(editorRequest())).status).toBe(403);
    expect(mocks.categories).not.toHaveBeenCalled();
  });

  it("reports a category lookup failure rather than returning misleading empty options", async () => {
    mocks.categories.mockRejectedValue(new Error("Catalog unavailable"));
    mocks.brands.mockResolvedValue([]);
    expect((await GET(editorRequest())).status).toBe(500);
  });
});
