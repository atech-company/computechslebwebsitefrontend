import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { getAdminOrders } from "@/lib/admin/commerce";
import { OrderWorkspace } from "@/components/admin/order-workspace";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const gate = await allowWorkspace("orders");
  if (!gate.allowed) return <AccessDenied workspace="Orders" />;
  const orders = await getAdminOrders();
  const q = (await searchParams).q;
  return <OrderWorkspace initial={orders} initialQuery={Array.isArray(q) ? q[0] || "" : q || ""} />;
}
