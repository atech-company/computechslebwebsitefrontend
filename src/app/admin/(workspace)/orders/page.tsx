import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { getAdminOrders } from "@/lib/admin/commerce";
import { OrderWorkspace } from "@/components/admin/order-workspace";

export default async function OrdersPage() {
  const gate = await allowWorkspace("orders");
  if (!gate.allowed) return <AccessDenied workspace="Orders" />;
  const orders = await getAdminOrders();
  return <OrderWorkspace initial={orders} />;
}
