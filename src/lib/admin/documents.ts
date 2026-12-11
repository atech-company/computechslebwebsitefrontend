import "server-only";

import { randomUUID } from "crypto";
import type { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/crypto";
import { ensureAdminSchema, getAdminDb } from "@/lib/admin/db";
import { blockSchema, type AdminBlock } from "@/lib/admin/pages";
import { isAssignableRole, type AssignableRole } from "@/lib/admin/permissions";
import { inspectCss } from "@/lib/admin/css-policy";
import { campaignSchema, collectionSchema, settingsSchema, themeSchema, type ChannelKey } from "@/lib/admin/theme";

export const documentKinds = ["theme", "code", "template", "channel", "campaign", "setting", "collection"] as const;
export type DocumentKind = (typeof documentKinds)[number];

export type AdminDocument = {
  id: string;
  kind: DocumentKind;
  key: string;
  title: string;
  status: string;
  body: unknown;
  version: number;
  updatedAt: string;
};

export type DocumentRevision = { version: number; title: string; status: string; body: unknown; createdAt: string };

type DocumentRow = RowDataPacket & { id: string; kind: DocumentKind; doc_key: string; title: string; status: string; body: unknown; version: number; updated_at: Date };

function asBody(value: unknown) {
  if (typeof value === "string") return JSON.parse(value) as unknown;
  return value;
}

function mapDocument(row: DocumentRow): AdminDocument {
  return { id: row.id, kind: row.kind, key: row.doc_key, title: row.title, status: row.status, body: asBody(row.body), version: Number(row.version), updatedAt: new Date(row.updated_at).toISOString() };
}

export async function listDocuments(kind: DocumentKind): Promise<AdminDocument[]> {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<DocumentRow[]>("SELECT id, kind, doc_key, title, status, body, version, updated_at FROM admin_documents WHERE kind = ? ORDER BY updated_at DESC", [kind]);
  return rows.map(mapDocument);
}

export async function getDocument(kind: DocumentKind, key: string): Promise<AdminDocument | null> {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<DocumentRow[]>("SELECT id, kind, doc_key, title, status, body, version, updated_at FROM admin_documents WHERE kind = ? AND doc_key = ? LIMIT 1", [kind, key]);
  return rows[0] ? mapDocument(rows[0]) : null;
}

export async function listDocumentRevisions(kind: DocumentKind, key: string): Promise<DocumentRevision[]> {
  const document = await getDocument(kind, key);
  if (!document) return [];
  const [rows] = await getAdminDb().execute<Array<RowDataPacket & { version: number; title: string; status: string; body: unknown; created_at: Date }>>("SELECT version, title, status, body, created_at FROM admin_document_revisions WHERE document_id = ? ORDER BY version DESC LIMIT 20", [document.id]);
  return rows.map((row) => ({ version: Number(row.version), title: row.title, status: row.status, body: asBody(row.body), createdAt: new Date(row.created_at).toISOString() }));
}

export async function saveDocument(input: { kind: DocumentKind; key: string; title: string; status: string; body: unknown }, actorId: number): Promise<AdminDocument> {
  await ensureAdminSchema();
  const db = getAdminDb();
  const [existing] = await db.execute<Array<RowDataPacket & { id: string; version: number }>>("SELECT id, version FROM admin_documents WHERE kind = ? AND doc_key = ? LIMIT 1", [input.kind, input.key]);
  const id = existing[0]?.id || randomUUID();
  const version = Number(existing[0]?.version || 0) + 1;
  const body = JSON.stringify(input.body);
  await db.execute(
    `INSERT INTO admin_documents (id, kind, doc_key, title, status, body, version, updated_by, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, IF(? = 'published', NOW(), NULL))
     ON DUPLICATE KEY UPDATE title = VALUES(title), status = VALUES(status), body = VALUES(body), version = VALUES(version), updated_by = VALUES(updated_by), published_at = IF(VALUES(status) = 'published', NOW(), published_at)`,
    [id, input.kind, input.key, input.title, input.status, body, version, actorId, input.status],
  );
  const saved = await getDocument(input.kind, input.key);
  if (!saved) throw new Error("The document could not be saved.");
  await db.execute("INSERT INTO admin_document_revisions (document_id, version, title, status, body, created_by) VALUES (?, ?, ?, ?, ?, ?)", [saved.id, version, input.title, input.status, body, actorId]);
  return saved;
}

export async function restoreDocument(kind: DocumentKind, key: string, version: number, actorId: number) {
  const current = await getDocument(kind, key);
  if (!current) throw new Error("That document was not found.");
  const [rows] = await getAdminDb().execute<Array<RowDataPacket & { title: string; status: string; body: unknown }>>("SELECT title, status, body FROM admin_document_revisions WHERE document_id = ? AND version = ? LIMIT 1", [current.id, version]);
  const revision = rows[0];
  if (!revision) throw new Error("That revision was not found.");
  const body = asBody(revision.body);
  if (kind === "code") {
    const css = body && typeof body === "object" && "css" in body ? String(body.css || "") : "";
    const inspected = inspectCss(css);
    if (!inspected.ok) throw new Error(inspected.message);
  }
  return saveDocument({ kind, key, title: revision.title, status: kind === "channel" ? "disconnected" : revision.status, body }, actorId);
}

export async function deleteDocument(kind: "campaign" | "collection", key: string) {
  await ensureAdminSchema();
  const document = await getDocument(kind, key);
  if (!document) throw new Error("That record was not found.");
  const db = getAdminDb();
  await db.execute("DELETE FROM admin_document_revisions WHERE document_id = ?", [document.id]);
  await db.execute("DELETE FROM admin_documents WHERE id = ?", [document.id]);
  return document;
}

export function parseDocumentBody(kind: DocumentKind, body: unknown, status: string) {
  if (kind === "theme") return { status, body: themeSchema.parse(body), key: "global" as const };
  if (kind === "code") return { status, body: z.object({ css: z.string().max(20000) }).parse(body) };
  if (kind === "template") return { status, body: z.object({ blocks: z.array(blockSchema).max(12) }).parse(body) };
  if (kind === "channel") return { status: "disconnected", body: z.object({ note: z.string().max(500).default("") }).parse(body) };
  if (kind === "campaign") return { status: z.enum(["draft", "scheduled"]).parse(status), body: campaignSchema.parse(body) };
  if (kind === "setting") return { status, body: settingsSchema.parse(body) };
  return { status, body: collectionSchema.parse(body) };
}

export async function listStaff() {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().query<Array<RowDataPacket & { id: number; email: string; display_name: string; role: string; active: number; created_at: Date }>>("SELECT id, email, display_name, role, active, created_at FROM admin_users ORDER BY id ASC");
  return rows.map((row) => ({ id: Number(row.id), email: row.email, displayName: row.display_name, role: row.role, active: Boolean(row.active), createdAt: new Date(row.created_at).toISOString() }));
}

export async function createStaff(input: { email: string; displayName: string; role: AssignableRole; password: string }) {
  if (!isAssignableRole(input.role)) throw new Error("That role cannot be assigned.");
  await ensureAdminSchema();
  try {
    await getAdminDb().execute("INSERT INTO admin_users (email, display_name, role, password_hash) VALUES (?, ?, ?, ?)", [input.email.toLowerCase(), input.displayName, input.role, hashPassword(input.password)]);
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "ER_DUP_ENTRY") throw new Error("That email is already on the staff list.");
    throw error;
  }
}

export async function setStaffActive(id: number, active: boolean, actorId: number) {
  if (id === actorId && !active) throw new Error("You cannot deactivate your own owner account.");
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<Array<RowDataPacket & { role: string }>>("SELECT role FROM admin_users WHERE id = ? LIMIT 1", [id]);
  if (!rows[0]) throw new Error("That staff account was not found.");
  if (rows[0].role === "owner" && !active) throw new Error("The owner account stays active.");
  await getAdminDb().execute("UPDATE admin_users SET active = ? WHERE id = ?", [active ? 1 : 0, id]);
}

export async function listActivity() {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().query<Array<RowDataPacket & { id: number; actor_id: number | null; action_name: string; target_type: string; target_id: string; metadata: unknown; created_at: Date; display_name: string | null }>>(
    "SELECT events.id, events.actor_id, events.action_name, events.target_type, events.target_id, events.metadata, events.created_at, users.display_name FROM admin_audit_events events LEFT JOIN admin_users users ON users.id = events.actor_id ORDER BY events.id DESC LIMIT 80",
  );
  return rows.map((row) => ({ id: Number(row.id), actor: row.display_name || "System", action: row.action_name, targetType: row.target_type, targetId: row.target_id, createdAt: new Date(row.created_at).toISOString() }));
}

export function channelKey(value: string): ChannelKey {
  const keys = ["whatsapp", "meta", "google", "tiktok", "marketplace", "pos"] as const;
  if (!(keys as readonly string[]).includes(value)) throw new Error("Unknown sales channel.");
  return value as ChannelKey;
}

export function templateKey(template: string, locale: string) {
  if (!["product", "category", "collection"].includes(template) || !["en", "ar"].includes(locale)) throw new Error("Unknown template.");
  return `${template}:${locale}`;
}

export function readBlocks(body: unknown): AdminBlock[] {
  const parsed = z.object({ blocks: z.array(blockSchema).max(12) }).safeParse(body);
  if (!parsed.success) return [];
  return parsed.data.blocks.filter((block) => !block.hidden);
}
