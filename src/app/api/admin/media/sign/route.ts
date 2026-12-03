import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { signMediaUpload } from "@/lib/admin/media";
import { jsonError, jsonOk } from "@/lib/api-response";
const schema = z.object({ name: z.string().min(1).max(240), type: z.string().max(100), size: z.number().int().positive() });
export async function POST(request: Request) { try { const user = await getAdminSession(); if (!user || !canAccess(user.role, "content")) return jsonOk({ message: "Permission denied" }, { status: 403 }); const result = await signMediaUpload(schema.parse(await request.json())); await writeAudit(user.id, "media.upload.signed", "media", result.publicUrl); return jsonOk(result); } catch (error) { return jsonError(error); } }
