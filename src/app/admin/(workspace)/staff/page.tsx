import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { StaffWorkspace } from "@/components/admin/staff-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { listStaff } from "@/lib/admin/documents";

export default async function StaffPage() {
  const gate = await allowWorkspace("staff");
  if (!gate.allowed) return <AccessDenied workspace="Staff" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  return <div className="admin-content"><StaffWorkspace initial={await listStaff()} /></div>;
}
