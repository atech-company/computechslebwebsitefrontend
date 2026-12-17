import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { clearOldPageRevisions, deletePageRevision, listPageRevisions, restorePageRevision } from "@/lib/admin/pages";
import { canAccess } from "@/lib/admin/permissions";
import { revalidateStorefront } from "@/lib/admin/revalidate-store";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    if (!canAccess(user.role, "content")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const pageId = z.string().uuid().parse(new URL(request.url).searchParams.get("pageId"));
    return jsonOk({ revisions: await listPageRevisions(pageId) });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "content")) return jsonOk({ message: user ? "Permission denied" : "Sign in required" }, { status: user ? 403 : 401 });
    const input = z.object({ pageId: z.string().uuid(), version: z.number().int().positive() }).parse(await request.json());
    const page = await restorePageRevision(input.pageId, input.version, user.id);
    await writeAudit(user.id, "page.restored", "page", page.id, { version: input.version, current: page.version });
    revalidateStorefront();
    return jsonOk({ page });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "content")) return jsonOk({ message: user ? "Permission denied" : "Sign in required" }, { status: user ? 403 : 401 });
    const input = z.object({ pageId: z.string().uuid(), version: z.number().int().positive().optional(), all: z.boolean().optional() }).parse(await request.json());
    if (input.all) {
      const result = await clearOldPageRevisions(input.pageId);
      await writeAudit(user.id, "page.revisions.cleared", "page", input.pageId, result);
      return jsonOk({ revisions: await listPageRevisions(input.pageId), removed: result.removed });
    }
    if (!input.version) return jsonOk({ message: "Choose a revision to remove." }, { status: 400 });
    await deletePageRevision(input.pageId, input.version);
    await writeAudit(user.id, "page.revision.deleted", "page", input.pageId, { version: input.version });
    return jsonOk({ revisions: await listPageRevisions(input.pageId) });
  } catch (error) { return jsonError(error); }
}
