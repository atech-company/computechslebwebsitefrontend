import { getAdminOrders } from "@/lib/admin/commerce";
import { OrderWorkspace } from "@/components/admin/order-workspace";
export default async function OrdersPage() { const orders = await getAdminOrders(); return <OrderWorkspace initial={orders} />; }
