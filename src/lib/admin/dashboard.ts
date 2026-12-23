import "server-only";
import { restFetch } from "@/lib/woocommerce/server-rest";
import { getAdminProductPage } from "@/lib/admin/commerce";
import { summarizeOrders, summarizeInventory, type DashboardOrder, type DashboardSnapshot } from "@/lib/admin/dashboard-model";

// Short, server-only refresh window avoids repeated requests by multiple dashboards.
// This contains aggregated operational data only, never session or customer details.
let cached: { value: DashboardSnapshot; until: number } | undefined;
let pending: Promise<DashboardSnapshot> | undefined;
export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  if(cached && Date.now()<cached.until) return cached.value;
  if(pending) return pending;
  pending = (async () => {
    const [orders, inventory] = await Promise.allSettled([
      restFetch<DashboardOrder[]>("/orders?per_page=100&orderby=date&order=desc&_fields=status,date_created_gmt,total,currency,billing.country,shipping.country", {timeoutMs:8000}),
      getAdminProductPage(1),
    ]);
    const value: DashboardSnapshot = {
      updatedAt:new Date().toISOString(),
      orders:orders.status==="fulfilled" && Array.isArray(orders.value) ? summarizeOrders(orders.value) : null,
      inventory:inventory.status==="fulfilled" ? summarizeInventory(inventory.value.products,inventory.value.total) : null,
    };
    // Do not hold errors for the full normal refresh interval.
    cached={value,until:Date.now()+(value.orders && value.inventory ? 20000 : 5000)};
    return value;
  })();
  try{return await pending;}finally{pending=undefined;}
}
