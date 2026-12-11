import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { inspectCss } from "@/lib/admin/css-policy";
import { channelKey, deleteDocument, documentKinds, getDocument, listDocumentRevisions, listDocuments, parseDocumentBody, restoreDocument, saveDocument, templateKey, type DocumentKind } from "@/lib/admin/documents";
import { canAccess, type Workspace } from "@/lib/admin/permissions";
import { revalidateStorefront } from "@/lib/admin/revalidate-store";
import { jsonError, jsonOk } from "@/lib/api-response";

function workspaceFor(kind: DocumentKind): Workspace {
  if (kind === "theme" || kind === "template") return "theme";
  if (kind === "code") return "code";
  if (kind === "channel") return "channels";
  if (kind === "campaign") return "marketing";
  if (kind === "setting") return "settings";
  return "collections";
}

function assertKey(kind: DocumentKind, key: string) {
  if (kind === "theme" && key !== "global") throw new Error("Unknown theme document.");
  if (kind === "code" && key !== "storefront") throw new Error("Unknown code document.");
  if (kind === "setting" && key !== "store") throw new Error("Unknown settings document.");
  if (kind === "channel") channelKey(key);
  if (kind === "template") {
    const [template, locale] = key.split(":");
    templateKey(template || "", locale || "");
  }
  if ((kind === "campaign" || kind === "collection") && !/^[a-z0-9-]{2,80}$/.test(key)) throw new Error("Use a short lowercase key.");
}

export async function GET(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    const url = new URL(request.url);
    const kind = z.enum(documentKinds).parse(url.searchParams.get("kind"));
    if (!canAccess(user.role, workspaceFor(kind))) return jsonOk({ message: "Permission denied" }, { status: 403 });
    const key = url.searchParams.get("key");
    if (!key) return jsonOk({ documents: await listDocuments(kind) });
    assertKey(kind, key);
    return jsonOk({ document: await getDocument(kind, key), revisions: await listDocumentRevisions(kind, key) });
  } catch (error) { return jsonError(error); }
}

export async function PUT(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    const input = z.object({ kind: z.enum(documentKinds), key: z.string().min(2).max(80), title: z.string().max(180).default(""), status: z.enum(["draft", "published", "disconnected", "scheduled"]).default("draft"), body: z.unknown() }).parse(await request.json());
    if (!canAccess(user.role, workspaceFor(input.kind))) return jsonOk({ message: "Permission denied" }, { status: 403 });
    assertKey(input.kind, input.key);
    let parsed = parseDocumentBody(input.kind, input.body, input.status);
    if (input.kind === "code") {
      const inspected = inspectCss(z.object({ css: z.string() }).parse(input.body).css);
      if (!inspected.ok) return jsonOk({ message: inspected.message }, { status: 400 });
      parsed = { status: input.status === "published" ? "published" : "draft", body: { css: inspected.css } };
    }
    const document = await saveDocument({ kind: input.kind, key: input.key, title: input.title, status: parsed.status, body: parsed.body }, user.id);
    await writeAudit(user.id, `${input.kind}.${parsed.status}`, input.kind, input.key, { version: document.version });
    if (["theme", "code", "template", "collection", "setting"].includes(input.kind)) revalidateStorefront();
    return jsonOk({ document });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    const input = z.object({ kind: z.enum(documentKinds), key: z.string().min(2).max(80), version: z.number().int().positive() }).parse(await request.json());
    if (!canAccess(user.role, workspaceFor(input.kind))) return jsonOk({ message: "Permission denied" }, { status: 403 });
    assertKey(input.kind, input.key);
    const document = await restoreDocument(input.kind, input.key, input.version, user.id);
    await writeAudit(user.id, `${input.kind}.restored`, input.kind, input.key, { version: input.version, current: document.version });
    if (["theme", "code", "template", "collection", "setting"].includes(input.kind)) revalidateStorefront();
    return jsonOk({ document });
  } catch (error) { return jsonError(error); }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    const input = z.object({
      kind: z.enum(["campaign", "collection"]),
      key: z.string().min(2).max(80),
    }).parse(await request.json());
    if (!canAccess(user.role, workspaceFor(input.kind))) {
      return jsonOk({ message: "Permission denied" }, { status: 403 });
    }
    assertKey(input.kind, input.key);
    const document = await deleteDocument(input.kind, input.key);
    await writeAudit(user.id, `${input.kind}.deleted`, input.kind, input.key, { title: document.title });
    if (input.kind === "collection") revalidateStorefront();
    return jsonOk({ document });
  } catch (error) { return jsonError(error); }
}
