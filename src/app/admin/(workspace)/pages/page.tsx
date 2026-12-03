import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { PageBuilder } from "@/components/admin/page-builder";
import { listAdminPages } from "@/lib/admin/pages";

export default async function PagesPage() {
  const gate = await allowWorkspace("content");
  if (!gate.allowed) return <AccessDenied workspace="Content" />;
  return <div className="admin-content"><PageBuilder initial={await listAdminPages()} /></div>;
}
