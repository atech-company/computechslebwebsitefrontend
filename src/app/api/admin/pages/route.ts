import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { listAdminPages, pageSchema, saveAdminPage } from "@/lib/admin/pages";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET() { try { const user = await getAdminSession(); if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 }); return jsonOk({ pages: await listAdminPages() }); } catch (error) { return jsonError(error); } }
export async function PUT(request: Request) { try { const user = await getAdminSession(); if (!user || !["owner", "editor"].includes(user.role)) return jsonOk({ message: "Permission denied" }, { status: 403 }); const page = await saveAdminPage(pageSchema.parse(await request.json()), user.id); await writeAudit(user.id, page.status === "published" ? "page.published" : "page.drafted", "page", page.id, { slug: page.slug, locale: page.locale, version: page.version }); return jsonOk({ page }); } catch (error) { return jsonError(error); } }
