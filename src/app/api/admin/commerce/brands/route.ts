import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { assignProductBrands, getAdminBrands, invalidateBrandCatalog, saveAdminBrand, searchBrandProducts } from "@/lib/admin/brands";
import { jsonError, jsonOk } from "@/lib/api-response";

const brandSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100).optional(),
  description: z.string().max(2000),
  image: z.object({ id: z.number().int().positive() }).optional(),
});
async function allowed() {
  const user = await getAdminSession();
  return user && canAccess(user.role, "brands") ? user : null;
}
const denied = () => jsonOk({ message: "Permission denied" }, { status: 403 });
function invalid(error: unknown) {
  return error instanceof z.ZodError ? jsonOk({ message: "Invalid brand information", issues: error.issues }, { status: 400 }) : jsonError(error);
}
export async function GET(request: Request) {
  try {
    if (!await allowed()) return denied();
    const q = new URL(request.url).searchParams.get("q");
    if (q !== null) {
      const query = z.string().trim().min(2).max(100).parse(q);
      return jsonOk({ products: await searchBrandProducts(query) });
    }
    return jsonOk({ brands: await getAdminBrands() });
  } catch (error) { return invalid(error); }
}
export async function POST(request: Request) {
  try {
    const user = await allowed();
    if (!user) return denied();
    const brand = await saveAdminBrand(brandSchema.parse(await request.json()));
    invalidateBrandCatalog();
    await writeAudit(user.id, "brand.created", "brand", String(brand.id), { name: brand.name });
    return jsonOk({ brand }, { status: 201 });
  } catch (error) { return invalid(error); }
}
export async function PUT(request: Request) {
  try {
    const user = await allowed();
    if (!user) return denied();
    const { id, ...input } = brandSchema.extend({ id: z.number().int().positive() }).parse(await request.json());
    const brand = await saveAdminBrand(input, id);
    invalidateBrandCatalog();
    await writeAudit(user.id, "brand.updated", "brand", String(id), { name: brand.name });
    return jsonOk({ brand });
  } catch (error) { return invalid(error); }
}
export async function PATCH(request: Request) {
  try {
    const user = await allowed();
    if (!user) return denied();
    const { productId, brandIds } = z.object({
      productId: z.number().int().positive(),
      brandIds: z.array(z.number().int().positive()).min(1).max(30),
    }).parse(await request.json());
    const ids = [...new Set(brandIds)];
    const product = await assignProductBrands(productId, ids);
    invalidateBrandCatalog(productId);
    await writeAudit(user.id, "product.brands.updated", "product", String(productId), { brandIds: ids });
    return jsonOk({ product });
  } catch (error) { return invalid(error); }
}
