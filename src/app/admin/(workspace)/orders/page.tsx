import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { listOrders } from "@/lib/admin/commerce-crud";
import { canManageCommerce } from "@/lib/admin/commerce-crud-schema";
import { OrderWorkspace } from "@/components/admin/order-workspace";

export default async function OrdersPage() {
  const gate=await allowWorkspace("orders");
  if(!gate.allowed)return <AccessDenied workspace="Orders"/>;
  const initial=await listOrders(1,"","all");
  return <OrderWorkspace initial={initial.items} initialPage={initial} canManage={canManageCommerce(gate.user.role)} canDelete={gate.user.role==="owner"}/>;
}
