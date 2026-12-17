import "server-only";

import { randomUUID } from "crypto";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { ensureAdminSchema, getAdminDb } from "@/lib/admin/db";

export const blockSchema = z.object({ id: z.string().min(1).max(80), type: z.enum(["hero", "banner", "text", "category-slider", "product-collection", "testimonial", "faq", "countdown", "media"]), title: z.string().max(180).default(""), body: z.string().max(1200).default(""), ctaLabel: z.string().max(80).default(""), ctaHref: z.string().max(240).default(""), image: z.string().max(600).default(""), hidden: z.boolean().default(false), settings: z.record(z.string(), z.unknown()).default({}) });
export const pageSchema = z.object({ id: z.string().uuid().optional(), slug: z.string().regex(/^[a-z0-9-]+$/).max(160), locale: z.enum(["en", "ar"]), title: z.string().min(1).max(180), seoDescription: z.string().max(320).default(""), status: z.enum(["draft", "published"]), blocks: z.array(blockSchema).max(40) });
export type AdminBlock = z.infer<typeof blockSchema>; export type AdminPage = z.infer<typeof pageSchema> & { id: string; version: number; updatedAt: string };

export async function listAdminPages(): Promise<AdminPage[]> { await ensureAdminSchema(); const [rows] = await getAdminDb().query<Array<RowDataPacket & { id: string; slug: string; locale: "en" | "ar"; title: string; seo_description: string; status: "draft" | "published"; blocks: string | AdminBlock[]; version: number; updated_at: Date }>>("SELECT id, slug, locale, title, seo_description, status, blocks, version, updated_at FROM admin_pages ORDER BY updated_at DESC"); return rows.map((row) => ({ id: row.id, slug: row.slug, locale: row.locale, title: row.title, seoDescription: row.seo_description, status: row.status, blocks: typeof row.blocks === "string" ? JSON.parse(row.blocks) : row.blocks, version: row.version, updatedAt: new Date(row.updated_at).toISOString() })); }

export async function saveAdminPage(input: z.infer<typeof pageSchema>, actorId: number): Promise<AdminPage> { await ensureAdminSchema(); const db = getAdminDb(); const id = input.id || randomUUID(); const [existing] = await db.execute<Array<RowDataPacket & { version: number }>>("SELECT version FROM admin_pages WHERE id = ? LIMIT 1", [id]); const version = Number(existing[0]?.version || 0) + 1; const blocks = JSON.stringify(input.blocks); await db.execute(`INSERT INTO admin_pages (id, slug, locale, title, seo_description, status, blocks, version, published_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, IF(? = 'published', NOW(), NULL), ?) ON DUPLICATE KEY UPDATE slug=VALUES(slug), locale=VALUES(locale), title=VALUES(title), seo_description=VALUES(seo_description), status=VALUES(status), blocks=VALUES(blocks), version=VALUES(version), published_at=IF(VALUES(status) = 'published', NOW(), published_at), updated_by=VALUES(updated_by)`, [id, input.slug, input.locale, input.title, input.seoDescription, input.status, blocks, version, input.status, actorId]); await db.execute("INSERT INTO admin_page_revisions (page_id, version, title, seo_description, blocks, created_by) VALUES (?, ?, ?, ?, ?, ?)", [id, version, input.title, input.seoDescription, blocks, actorId]); return { ...input, id, version, updatedAt: new Date().toISOString() }; }

export async function getPublishedAdminPage(slug: string, locale: "en" | "ar"): Promise<Pick<AdminPage, "title" | "blocks"> | null> {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<Array<RowDataPacket & { title: string; blocks: string | AdminBlock[] }>>("SELECT title, blocks FROM admin_pages WHERE slug = ? AND locale = ? AND status = 'published' LIMIT 1", [slug, locale]);
  const page = rows[0];
  if (!page) return null;
  const blocks = typeof page.blocks === "string" ? JSON.parse(page.blocks) as AdminBlock[] : page.blocks;
  return { title: page.title, blocks: blocks.filter((block) => !block.hidden) };
}

export async function deleteAdminPage(pageId: string) {
  await ensureAdminSchema();
  const db = getAdminDb();
  const [rows] = await db.execute<Array<RowDataPacket & { id: string; slug: string; locale: string }>>("SELECT id, slug, locale FROM admin_pages WHERE id = ? LIMIT 1", [pageId]);
  const page = rows[0];
  if (!page) throw new Error("That page was not found.");
  await db.execute("DELETE FROM admin_page_revisions WHERE page_id = ?", [pageId]);
  await db.execute("DELETE FROM admin_pages WHERE id = ?", [pageId]);
  return { id: page.id, slug: page.slug, locale: page.locale };
}

export async function listPageRevisions(pageId: string) {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<Array<RowDataPacket & { version: number; title: string; created_at: Date }>>("SELECT version, title, created_at FROM admin_page_revisions WHERE page_id = ? ORDER BY version DESC LIMIT 20", [pageId]);
  return rows.map((row) => ({ version: Number(row.version), title: row.title, createdAt: new Date(row.created_at).toISOString() }));
}

export async function restorePageRevision(pageId: string, version: number, actorId: number) {
  await ensureAdminSchema();
  const db = getAdminDb();
  const [rows] = await db.execute<Array<RowDataPacket & { title: string; seo_description: string; blocks: string | AdminBlock[] }>>("SELECT title, seo_description, blocks FROM admin_page_revisions WHERE page_id = ? AND version = ? LIMIT 1", [pageId, version]);
  const revision = rows[0];
  if (!revision) throw new Error("That revision was not found.");
  const [pages] = await db.execute<Array<RowDataPacket & { slug: string; locale: "en" | "ar" }>>("SELECT slug, locale FROM admin_pages WHERE id = ? LIMIT 1", [pageId]);
  const page = pages[0];
  if (!page) throw new Error("That page was not found.");
  const blocks = pageSchema.shape.blocks.parse(typeof revision.blocks === "string" ? JSON.parse(revision.blocks) : revision.blocks);
  const stored = JSON.stringify(blocks);
  await db.execute("UPDATE admin_pages SET title = ?, seo_description = ?, status = 'published', blocks = ?, version = ?, published_at = NOW(), updated_by = ? WHERE id = ?", [revision.title, revision.seo_description, stored, version, actorId, pageId]);
  return { id: pageId, slug: page.slug, locale: page.locale, title: revision.title, seoDescription: revision.seo_description, status: "published" as const, blocks, version, updatedAt: new Date().toISOString() };
}

export async function deletePageRevision(pageId: string, version: number) {
  await ensureAdminSchema();
  const db = getAdminDb();
  const [pages] = await db.execute<Array<RowDataPacket & { version: number }>>("SELECT version FROM admin_pages WHERE id = ? LIMIT 1", [pageId]);
  if (!pages[0]) throw new Error("That page was not found.");
  if (Number(pages[0].version) === version) throw new Error("The live version stays. Remove the older copies instead.");
  const [result] = await db.execute<ResultSetHeader>("DELETE FROM admin_page_revisions WHERE page_id = ? AND version = ?", [pageId, version]);
  if (!result.affectedRows) throw new Error("That revision was not found.");
}

export async function clearOldPageRevisions(pageId: string) {
  await ensureAdminSchema();
  const db = getAdminDb();
  const [pages] = await db.execute<Array<RowDataPacket & { version: number }>>("SELECT version FROM admin_pages WHERE id = ? LIMIT 1", [pageId]);
  if (!pages[0]) throw new Error("That page was not found.");
  const [result] = await db.execute<ResultSetHeader>("DELETE FROM admin_page_revisions WHERE page_id = ? AND version <> ?", [pageId, Number(pages[0].version)]);
  return { removed: result.affectedRows };
}
