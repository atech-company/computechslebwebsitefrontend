import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { RecordWorkspace } from "@/components/admin/record-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { listDocuments } from "@/lib/admin/documents";

export default async function CollectionsPage() {
  const gate = await allowWorkspace("collections");
  if (!gate.allowed) return <AccessDenied workspace="Collections" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const records = (await listDocuments("collection")).map((document) => {
    const body = { description: "", href: "/shop", locale: "both" };
    if (document.body && typeof document.body === "object") {
      for (const [key, value] of Object.entries(document.body)) if (typeof value === "string" && key in body) body[key as keyof typeof body] = value;
    }
    return { key: document.key, title: document.title, status: document.status, body };
  });
  return <div className="admin-content"><RecordWorkspace kind="collection" createLabel="New collection" records={records} fields={[{ name: "description", label: "Description", kind: "textarea" }, { name: "href", label: "Storefront path" }, { name: "locale", label: "Locale (en, ar, or both)" }]} /></div>;
}
