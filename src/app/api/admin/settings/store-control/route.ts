import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { commerceSources, getStoreControlAdminView, saveStoreControlSettings, storeControlSchema, testAiConnection, testStoreConnection } from "@/lib/admin/store-control";
import { jsonError, jsonOk } from "@/lib/api-response";

function refreshCommerceCaches() {
  for (const tag of ["store-control", "products", "categories", "brands", "attributes", "collection-data"]) revalidateTag(tag, { expire: 0 });
  revalidatePath("/", "layout");
}

export async function GET() {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "settings")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    return jsonOk({ settings: await getStoreControlAdminView() });
  } catch (error) { return jsonError(error); }
}

export async function PUT(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "settings")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const input = storeControlSchema.extend({ clearAiApiKey: z.boolean().optional() }).parse(await request.json());
    const saved = await saveStoreControlSettings(input, user.id, { clearAiApiKey: input.clearAiApiKey });
    refreshCommerceCaches();
    await writeAudit(user.id, "store-control.updated", "settings", "commerce", { primarySource: saved.primarySource, writeTargets: saved.writeTargets, cacheSeconds: saved.cacheSeconds });
    return jsonOk({ settings: await getStoreControlAdminView(), message: "Store control settings saved." });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "settings")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const input = z.object({ provider: z.enum([...commerceSources, "openrouter"] as const) }).parse(await request.json());
    const result = input.provider === "openrouter" ? await testAiConnection() : await testStoreConnection(input.provider);
    await writeAudit(user.id, "store-control.connection-tested", "settings", input.provider, { ok: result.ok, latencyMs: result.latencyMs });
    return jsonOk({ result }, { status: result.ok ? 200 : 422 });
  } catch (error) { return jsonError(error); }
}
