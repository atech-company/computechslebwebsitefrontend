import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { LiveDashboard } from "@/components/admin/live-dashboard";
import { canAccess } from "@/lib/admin/permissions";
export default async function AnalyticsPage() {
  const gate = await allowWorkspace("analytics");
  if (!gate.allowed) return <AccessDenied workspace="Analytics" />;
  return <LiveDashboard canViewOrders={canAccess(gate.user.role,"orders")} canViewInventory={canAccess(gate.user.role,"inventory")}/>;
}
