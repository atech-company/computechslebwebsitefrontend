import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { RecordWorkspace } from "@/components/admin/record-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { listDocuments, type AdminDocument } from "@/lib/admin/documents";

function recordsFrom(documents: AdminDocument[], fields: string[]) {
  return documents.map((document) => {
    const body: Record<string, string> = Object.fromEntries(fields.map((field) => [field, ""]));
    if (document.body && typeof document.body === "object") {
      for (const [key, value] of Object.entries(document.body)) if (typeof value === "string") body[key] = value;
    }
    return { key: document.key, title: document.title, status: document.status, body };
  });
}

export default async function MarketingPage() {
  const gate = await allowWorkspace("marketing");
  if (!gate.allowed) return <AccessDenied workspace="Marketing" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const fields = ["utmSource", "utmMedium", "utmCampaign", "segment", "message"];
  return <div className="admin-content"><RecordWorkspace kind="campaign" createLabel="New campaign" records={recordsFrom(await listDocuments("campaign"), fields)} fields={[{ name: "utmSource", label: "UTM source" }, { name: "utmMedium", label: "UTM medium" }, { name: "utmCampaign", label: "UTM campaign" }, { name: "segment", label: "Segment" }, { name: "message", label: "Message template", kind: "textarea" }]} /></div>;
}
