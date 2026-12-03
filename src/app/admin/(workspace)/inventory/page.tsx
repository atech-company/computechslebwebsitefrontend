import { getAdminProducts } from "@/lib/admin/commerce";
import { InventoryTable } from "@/components/admin/inventory-table";
export default async function InventoryPage() { const products = await getAdminProducts(); return <div className="admin-content"><InventoryTable initial={products}/></div>; }
