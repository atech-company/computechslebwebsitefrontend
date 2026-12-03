import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { getAdminCoupons, getAdminOrders, getAdminProducts } from "@/lib/admin/commerce";

export default async function AnalyticsPage() {
  const gate = await allowWorkspace("analytics");
  if (!gate.allowed) return <AccessDenied workspace="Analytics" />;
  const [ordersResult, productsResult, couponsResult] = await Promise.allSettled([getAdminOrders(), getAdminProducts(), getAdminCoupons()]);
  const orders = ordersResult.status === "fulfilled" ? ordersResult.value : [];
  const products = productsResult.status === "fulfilled" ? productsResult.value : [];
  const coupons = couponsResult.status === "fulfilled" ? couponsResult.value : [];
  const paid = orders.filter((order) => ["processing", "completed"].includes(order.status));
  const gross = paid.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const refunds = orders.filter((order) => ["refunded", "cancelled", "failed"].includes(order.status)).length;
  const counts = new Map<string, number>();
  for (const order of paid) for (const item of order.line_items) counts.set(item.name, (counts.get(item.name) || 0) + item.quantity);
  const top = [...counts.entries()].sort((left, right) => right[1] - left[1]).slice(0, 5);
  const low = products.filter((product) => product.manage_stock && (product.stock_quantity ?? 0) <= 3);
  const usage = coupons.reduce((sum, coupon) => sum + Number(coupon.usage_count || 0), 0);
  return <div className="admin-content space-y-6"><section className="admin-stat-grid"><article className="admin-stat"><span>Paid orders</span><b>{paid.length}</b></article><article className="admin-stat"><span>Order value</span><b>${gross.toFixed(2)}</b></article><article className="admin-stat"><span>Average order</span><b>${paid.length ? (gross / paid.length).toFixed(2) : "0.00"}</b></article><article className="admin-stat"><span>Refunds and failures</span><b>{refunds}</b></article></section><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE REPORT</p><h2>Latest response</h2></div></div><p className="admin-empty">These figures come from the latest WooCommerce pages, not a separate analytics warehouse. Coupon uses in this response: {usage}. Low-stock products: {low.length}.</p>{top.length ? <div className="admin-table">{top.map(([name, quantity]) => <div key={name}><b>{name}</b><span>Units in paid orders</span><strong>{quantity}</strong></div>)}</div> : <p className="admin-empty">No paid line items in the latest order page.</p>}</section></div>;
}
