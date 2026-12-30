import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { getAdminBrands, invalidateBrandCatalog } from "@/lib/admin/brands";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { deleteAdminProduct, getAdminProductCategories, getAdminProductPage, getAdminProducts, saveAdminProduct, updateAdminProductStock } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getStoreControlSettings } from "@/lib/admin/store-control";
import { getAlternativeCatalog, providerProductId } from "@/lib/admin/storefront-catalog";
import { storeFetch } from "@/lib/woocommerce/store-client";

const commerceIdSchema = z.union([z.number().int().positive(), z.string().trim().min(1).max(255)]);
const stockStatusSchema = z.enum(["instock", "outofstock", "onbackorder"]);
const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  status: z.enum(["draft", "pending", "private", "publish"]),
  featured: z.boolean(),
  catalog_visibility: z.enum(["visible", "catalog", "search", "hidden"]),
  description: z.string().max(50_000).optional(),
  short_description: z.string().max(10_000).optional(),
  sku: z.string().trim().max(100).optional(),
  regular_price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  sale_price: z.string().regex(/^(\d+(\.\d{1,2})?)?$/).optional(),
  manage_stock: z.boolean(),
  stock_quantity: z.number().int().min(0).nullable().optional(),
  stock_status: stockStatusSchema,
  backorders: z.enum(["no", "notify", "yes"]).optional(),
  weight: z.string().max(30).optional(),
  dimensions: z.object({
    length: z.string().max(30).optional(),
    width: z.string().max(30).optional(),
    height: z.string().max(30).optional(),
  }).optional(),
  purchase_note: z.string().max(10_000).optional(),
  categories: z.array(z.object({ id: commerceIdSchema })).max(30),
  brands: z.array(z.object({ id: z.number().int().positive() })).max(30).optional(),
  tags: z.array(z.object({ name: z.string().trim().min(1).max(100) })).max(50),
  images: z.array(z.object({
    id: commerceIdSchema.optional(),
    src: z.string().url().refine((src) => /^https?:\/\//i.test(src), "HTTP or HTTPS image URL required"),
    name: z.string().max(255).optional(),
    alt: z.string().max(500).optional(),
  })).max(30),
});

function refreshProductCache(id?: string | number) {
  for (const tag of ["products", "search-suggestions", "collection-data", "categories", "brands", "attributes"]) revalidateTag(tag, { expire: 0 });
  if (id !== undefined) revalidateTag(`product-${id}`, { expire: 0 });
  revalidatePath("/", "layout");
}

export async function GET(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    if (!canAccess(user.role, "products") && !canAccess(user.role, "inventory")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const params = new URL(request.url).searchParams;
    if (params.get("editor") === "1") {
      if (!canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 });
      const [categories, brands] = await Promise.all([getAdminProductCategories(), getAdminBrands().catch(() => undefined)]);
      return jsonOk({ categories, brands }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (params.has("page")) {
      const page = Number(params.get("page"));
      const query = (params.get("q") || "").trim();
      if (!Number.isSafeInteger(page) || page < 1 || page > 100000 || query.length > 180) {
        return jsonOk({ message: "Invalid product page or search." }, { status: 400 });
      }
      return jsonOk(await getAdminProductPage(page, query));
    }
    return jsonOk({ products: await getAdminProducts() });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "inventory")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const input = z.object({ id: commerceIdSchema, stockQuantity: z.number().int().min(0).nullable(), stockStatus: stockStatusSchema }).parse(await request.json());
    const product = await updateAdminProductStock(input.id, input.stockQuantity, input.stockStatus);
    refreshProductCache(input.id);
    await writeAudit(user.id, "product.stock.updated", "product", String(input.id), { stockQuantity: input.stockQuantity, stockStatus: input.stockStatus });
    return jsonOk({ product });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const input = productSchema.parse(await request.json());
    const product = await saveAdminProduct(input);
    invalidateBrandCatalog(product.id);
    refreshProductCache(product.id);
    await writeAudit(user.id, "product.created", "product", String(product.id), { name: product.name });
    return jsonOk({ product }, { status: 201 });
  } catch (error) { return jsonError(error); }
}

export async function PUT(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const { id, ...input } = productSchema.extend({ id: commerceIdSchema }).parse(await request.json());
    const product = await saveAdminProduct(input, id);
    invalidateBrandCatalog(product.id);
    refreshProductCache(product.id);
    await writeAudit(user.id, "product.updated", "product", String(product.id), { name: product.name });
    return jsonOk({ product });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || user.role !== "owner") return jsonOk({ message: "Only the store owner can delete products." }, { status: 403 });
    const { id } = z.object({ id: commerceIdSchema }).parse(await request.json());
    const { primarySource } = await getStoreControlSettings();
    const product = await deleteAdminProduct(id, primarySource);
    invalidateBrandCatalog(product.id);
    refreshProductCache(id);
    const warnings: string[] = [];
    try {
      await writeAudit(user.id, "product.deleted", "product", String(id), { name: product.name, provider: primarySource });
    } catch {
      warnings.push("Product was deleted, but its audit entry could not be saved.");
    }

    let storefrontVerified = false;
    if (primarySource !== "woocommerce") {
      try {
        const catalog = await getAlternativeCatalog(true);
        const publicId = providerProductId(primarySource, product.id);
        storefrontVerified = catalog !== null && !catalog.some((item) => item.id === publicId);
        if (!storefrontVerified) warnings.push("The storefront still returns this product, or the catalog source changed during deletion.");
      } catch {
        warnings.push("Deletion accepted, but the public storefront could not be verified.");
      }
    } else {
      try {
        const { data } = await storeFetch<Array<{ id: number }>>({
          path: "/products", query: { include: String(product.id), per_page: 1, _fields: "id" },
          cache: "no-store", timeoutMs: 4000, retries: 0,
        });
        if (!Array.isArray(data)) throw new Error("Unexpected storefront response.");
        storefrontVerified = !data.some((item) => String(item.id) === String(product.id));
        if (!storefrontVerified) warnings.push("WooCommerce accepted the deletion, but the public catalog still returns this item. Check WordPress/CDN caching.");
      } catch {
        warnings.push("Deletion accepted, but the public storefront could not be verified.");
      }
    }
    return jsonOk({ product, storefrontVerified, warnings });
  } catch (error) { return jsonError(error); }
}
