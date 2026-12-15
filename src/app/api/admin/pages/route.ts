import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { z } from "zod";
import { deleteAdminPage, listAdminPages, pageSchema, saveAdminPage } from "@/lib/admin/pages";
import { canAccess } from "@/lib/admin/permissions";
import { revalidateStorefront } from "@/lib/admin/revalidate-store";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    if (!canAccess(user.role, "content")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    return jsonOk({ pages: await listAdminPages() });
  } catch (error) { return jsonError(error); }
}

export async function PUT(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "content")) return jsonOk({ message: user ? "Permission denied" : "Sign in required" }, { status: user ? 403 : 401 });
    const page = await saveAdminPage(pageSchema.parse(await request.json()), user.id);
    await writeAudit(user.id, page.status === "published" ? "page.published" : "page.drafted", "page", page.id, { slug: page.slug, locale: page.locale, version: page.version });
    revalidateStorefront();
    return jsonOk({ page });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "content")) return jsonOk({ message: user ? "Permission denied" : "Sign in required" }, { status: user ? 403 : 401 });
    const input = z.object({ id: z.string().uuid() }).parse(await request.json());
    const page = await deleteAdminPage(input.id);
    await writeAudit(user.id, "page.deleted", "page", page.id, { slug: page.slug, locale: page.locale });
    revalidateStorefront();
    return jsonOk({ page });
  } catch (error) { return jsonError(error); }
}
