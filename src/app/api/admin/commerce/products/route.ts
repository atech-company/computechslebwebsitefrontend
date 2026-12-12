import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { deleteAdminProduct, getAdminProducts, saveAdminProduct, updateAdminProductStock } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";

const optionalMoney = z.union([z.literal(""), z.string().regex(/^\d+(\.\d{1,2})?$/)]).optional();
const optionalMeasurement = z.union([z.literal(""), z.string().regex(/^\d+(\.\d{1,3})?$/)]).optional();
const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  status: z.enum(["draft", "pending", "private", "publish"]),
  featured: z.boolean(),
  catalog_visibility: z.enum(["visible", "catalog", "search", "hidden"]),
  description: z.string().max(30000).optional(),
  short_description: z.string().max(5000).optional(),
  sku: z.string().trim().max(100).optional(),
  regular_price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  sale_price: optionalMoney,
  manage_stock: z.boolean(),
  stock_quantity: z.number().int().min(0).nullable().optional(),
  stock_status: z.enum(["instock", "outofstock", "onbackorder"]),
  weight: optionalMeasurement,
  dimensions: z.object({ length: optionalMeasurement, width: optionalMeasurement, height: optionalMeasurement }),
  purchase_note: z.string().max(5000).optional(),
  categories: z.array(z.object({ id: z.union([z.number().int().positive(), z.string().min(1).max(200)]) })).max(50),
  tags: z.array(z.object({ name: z.string().trim().min(1).max(100) })).max(50),
  images: z.array(z.object({ id: z.union([z.number().int().positive(), z.string().min(1).max(200)]).optional(), src: z.string().url(), name: z.string().max(200).optional(), alt: z.string().max(300).optional() })).max(30),
});

function refreshProductCache(id?: number | string) {
  revalidateTag("products", { expire: 0 });
  revalidateTag("collection-data", { expire: 0 });
  if (id) revalidateTag(`product-${id}`, { expire: 0 });
}

export async function GET() {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    if (!canAccess(user.role, "products") && !canAccess(user.role, "inventory")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    return jsonOk({ products: await getAdminProducts() });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "inventory")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const input = z.object({ id: z.union([z.number().int().positive(), z.string().min(1).max(200)]), stockQuantity: z.number().int().min(0).nullable(), stockStatus: z.enum(["instock", "outofstock", "onbackorder"]) }).parse(await request.json());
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
    refreshProductCache(product.id);
    await writeAudit(user.id, "product.created", "product", String(product.id), { name: product.name, status: product.status });
    return jsonOk({ product }, { status: 201 });
  } catch (error) { return jsonError(error); }
}

export async function PUT(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const input = productSchema.extend({ id: z.union([z.number().int().positive(), z.string().min(1).max(200)]) }).parse(await request.json());
    const product = await saveAdminProduct(input, input.id);
    refreshProductCache(product.id);
    await writeAudit(user.id, "product.updated", "product", String(product.id), { name: product.name, status: product.status });
    return jsonOk({ product });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || user.role !== "owner") return jsonOk({ message: "Only the store owner can delete products." }, { status: 403 });
    const input = z.object({ id: z.union([z.number().int().positive(), z.string().min(1).max(200)]) }).parse(await request.json());
    const product = await deleteAdminProduct(input.id);
    refreshProductCache(input.id);
    await writeAudit(user.id, "product.deleted", "product", String(input.id), { name: product.name });
    return jsonOk({ product });
  } catch (error) { return jsonError(error); }
}
