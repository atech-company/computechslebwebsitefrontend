import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { CodeWorkspace } from "@/components/admin/code-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getDocument, listDocumentRevisions } from "@/lib/admin/documents";

export default async function CodePage() {
  const gate = await allowWorkspace("code");
  if (!gate.allowed) return <AccessDenied workspace="Code" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const [document, revisions] = await Promise.all([getDocument("code", "storefront"), listDocumentRevisions("code", "storefront")]);
  const css = document?.body && typeof document.body === "object" && "css" in document.body ? String(document.body.css || "") : "";
  return <div className="admin-content"><CodeWorkspace initial={css} revisions={revisions.map((revision) => ({ version: revision.version, createdAt: revision.createdAt, status: revision.status, body: revision.body && typeof revision.body === "object" && "css" in revision.body ? { css: String(revision.body.css || "") } : { css: "" } }))} /></div>;
}
