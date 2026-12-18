import { z } from "zod";
import { invalidateBrandCatalog } from "@/lib/admin/brands";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { deleteAdminProduct, getAdminProducts, saveAdminProduct, updateAdminProductStock } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";

const commerceIdSchema = z.union([z.number().int().positive(), z.string().trim().min(1)]);
const stockStatusSchema = z.enum(["instock", "outofstock", "onbackorder"]);
const productSchema = z.object({
  name: z.string().min(2).max(180),
  status: z.enum(["draft", "pending", "private", "publish"]),
  featured: z.boolean(),
  catalog_visibility: z.enum(["visible", "catalog", "search", "hidden"]),
  description: z.string().max(10000).optional(),
  short_description: z.string().max(10000).optional(),
  sku: z.string().max(100).optional(),
  regular_price: z.string().regex(/^\d+(\.\d{1,2})?$/),
  sale_price: z.string().regex(/^(\d+(\.\d{1,2})?)?$/).optional(),
  manage_stock: z.boolean(),
  stock_quantity: z.number().int().min(0).nullable().optional(),
  stock_status: stockStatusSchema,
  weight: z.string().optional(),
  dimensions: z.object({
    length: z.string().optional(),
    width: z.string().optional(),
    height: z.string().optional(),
  }).optional(),
  purchase_note: z.string().max(10000).optional(),
  categories: z.array(z.object({ id: commerceIdSchema })),
  brands: z.array(z.object({ id: z.number().int().positive() })).max(30).optional(),
  tags: z.array(z.object({ name: z.string().trim().min(1) })),
  images: z.array(z.object({
    id: commerceIdSchema.optional(),
    src: z.string().url().refine((src) => /^https?:\/\//i.test(src), "HTTP or HTTPS image URL required"),
    name: z.string().optional(),
    alt: z.string().optional(),
  })).max(30),
});


export async function GET() { try { const user = await getAdminSession(); if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 }); if (!canAccess(user.role, "products") && !canAccess(user.role, "inventory")) return jsonOk({ message: "Permission denied" }, { status: 403 }); return jsonOk({ products: await getAdminProducts() }); } catch (error) { return jsonError(error); } }
export async function PATCH(request: Request) { try { const user = await getAdminSession(); if (!user || !canAccess(user.role, "inventory")) return jsonOk({ message: "Permission denied" }, { status: 403 }); const input = z.object({ id: commerceIdSchema, stockQuantity: z.number().int().min(0).nullable(), stockStatus: z.enum(["instock", "outofstock", "onbackorder"]) }).parse(await request.json()); const product = await updateAdminProductStock(input.id, input.stockQuantity, input.stockStatus); await writeAudit(user.id, "product.stock.updated", "product", String(input.id), { stockQuantity: input.stockQuantity, stockStatus: input.stockStatus }); return jsonOk({ product }); } catch (error) { return jsonError(error); } }
export async function POST(request: Request) { try { const user = await getAdminSession(); if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 }); const input = productSchema.parse(await request.json()); const product = await saveAdminProduct(input); invalidateBrandCatalog(product.id); await writeAudit(user.id, "product.created", "product", String(product.id), { name: product.name }); return jsonOk({ product }, { status: 201 }); } catch (error) { return jsonError(error); } }
export async function PUT(request: Request) { try { const user = await getAdminSession(); if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 }); const { id, ...input } = productSchema.extend({ id: commerceIdSchema }).parse(await request.json()); const product = await saveAdminProduct(input, id); invalidateBrandCatalog(product.id); await writeAudit(user.id, "product.updated", "product", String(product.id), { name: product.name }); return jsonOk({ product }); } catch (error) { return jsonError(error); } }
export async function DELETE(request: Request) { try { const user = await getAdminSession(); if (!user || user.role !== "owner") return jsonOk({ message: "Only the store owner can delete products." }, { status: 403 }); const input = z.object({ id: commerceIdSchema }).parse(await request.json()); const product = await deleteAdminProduct(input.id); invalidateBrandCatalog(product.id); await writeAudit(user.id, "product.deleted", "product", String(input.id), { name: product.name }); return jsonOk({ product }); } catch (error) { return jsonError(error); } }
