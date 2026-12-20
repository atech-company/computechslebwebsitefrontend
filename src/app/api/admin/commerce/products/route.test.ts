import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(), audit: vi.fn(), remove: vi.fn(), settings: vi.fn(),
  storefront: vi.fn(), tag: vi.fn(), path: vi.fn(), brand: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidateTag: mocks.tag, revalidatePath: mocks.path }));
vi.mock("@/lib/admin/auth", () => ({ getAdminSession: mocks.session, writeAudit: mocks.audit }));
vi.mock("@/lib/admin/brands", () => ({ invalidateBrandCatalog: mocks.brand }));
vi.mock("@/lib/admin/commerce", () => ({
  deleteAdminProduct: mocks.remove, getAdminProductPage: vi.fn(), getAdminProducts: vi.fn(),
  saveAdminProduct: vi.fn(), updateAdminProductStock: vi.fn(),
}));
vi.mock("@/lib/admin/store-control", () => ({ getStoreControlSettings: mocks.settings }));
vi.mock("@/lib/woocommerce/store-client", () => ({ storeFetch: mocks.storefront }));
import { DELETE } from "./route";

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
    expect(await (await DELETE(request())).json()).toMatchObject({ storefrontVerified: false, warnings: [expect.stringContaining("not WooCommerce")] });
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
