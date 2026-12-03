import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ThemeWorkspace } from "@/components/admin/theme-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getDocument, listDocumentRevisions } from "@/lib/admin/documents";
import type { AdminBlock } from "@/lib/admin/pages";
import { themeDefaults, themeSchema, type TemplateName } from "@/lib/admin/theme";

const names: TemplateName[] = ["product", "category", "collection"];

export default async function ThemePage() {
  const gate = await allowWorkspace("theme");
  if (!gate.allowed) return <AccessDenied workspace="Theme" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const [themeDoc, revisions, ...templates] = await Promise.all([
    getDocument("theme", "global"),
    listDocumentRevisions("theme", "global"),
    ...names.map((name) => getDocument("template", `${name}:en`)),
  ]);
  const parsed = themeDoc ? themeSchema.safeParse(themeDoc.body) : null;
  const slots = Object.fromEntries(names.map((name, index) => {
    const document = templates[index];
    const blocks = document?.body && typeof document.body === "object" && "blocks" in document.body ? document.body.blocks as AdminBlock[] : [];
    return [name, { title: document?.title || name, status: document?.status === "published" ? "published" : "draft", blocks }];
  })) as Record<TemplateName, { title: string; status: "draft" | "published"; blocks: AdminBlock[] }>;
  return <div className="admin-content"><ThemeWorkspace initial={parsed?.success ? parsed.data : themeDefaults} revisions={revisions.map((revision) => ({ version: revision.version, createdAt: revision.createdAt, status: revision.status }))} templates={slots} /></div>;
}
