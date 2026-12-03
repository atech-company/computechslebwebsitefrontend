import { z } from "zod";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getPublishedAdminPage } from "@/lib/admin/pages";
import { jsonError, jsonOk } from "@/lib/api-response";
export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) { try { const { slug } = await context.params; const locale = z.enum(["en", "ar"]).catch("en").parse(new URL(request.url).searchParams.get("locale")); if (!adminDatabaseConfigured()) return jsonOk({ page: null }); return jsonOk({ page: await getPublishedAdminPage(slug, locale) }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } }); } catch (error) { return jsonError(error); } }
