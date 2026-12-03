import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { InventoryTable } from "@/components/admin/inventory-table";
import { getAdminProducts } from "@/lib/admin/commerce";

export default async function InventoryPage() {
  const gate = await allowWorkspace("inventory");
  if (!gate.allowed) return <AccessDenied workspace="Inventory" />;
  return <div className="admin-content"><InventoryTable initial={await getAdminProducts()} /></div>;
}
