import Link from "next/link";
import { LiveDashboard } from "@/components/admin/live-dashboard";
import { requireAdmin } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { unstable_noStore as noStore } from "next/cache";
import { AlertTriangle, ArrowUpRight, Boxes, FilePenLine, ReceiptText } from "lucide-react";
import { getAdminProducts, getAdminSalesToday } from "@/lib/admin/commerce";

export default async function AdminOverviewPage() {
  noStore();
  const user = await requireAdmin();
  if (canAccess(user.role, "analytics")) return <LiveDashboard canViewOrders={canAccess(user.role,"orders")} canViewInventory={canAccess(user.role,"inventory")}/>;
  // Preserve the existing overview for staff outside the analytics role.
  const [salesResult, productsResult] = await Promise.allSettled([getAdminSalesToday(), getAdminProducts()]);
  const sales = salesResult.status === "fulfilled" ? salesResult.value : { totalSales: 0, totalOrders: 0, source: "latest-page" as const };
  const products = productsResult.status === "fulfilled" ? productsResult.value : [];
  const lowStock = products.filter((item) => item.manage_stock && (item.stock_quantity ?? 0) <= 3);
  const cards = [["Orders today", String(sales.totalOrders), ReceiptText, "/admin/orders"], ["Low stock", String(lowStock.length), AlertTriangle, "/admin/inventory"], ["Catalog items", String(products.length), Boxes, "/admin/products"], ["Storefront pages", "Editor", FilePenLine, "/admin/pages"]] as const;
  const salesCaption = sales.source === "today" ? "Today’s WooCommerce sales" : "Latest order page, not today’s total";
  return <div className="admin-content space-y-7"><section className="admin-hero"><div><p className="admin-kicker">TODAY AT COMPUTECHS</p><h2>Everything is in motion.</h2><p>Orders, stock, and storefront publishing in one focused workspace.</p></div><div className="admin-revenue"><small>Today’s sales</small><b>${sales.totalSales.toFixed(2)}</b><span>{salesCaption}</span></div></section><section className="admin-stat-grid">{cards.map(([label, value, Icon, href]) => <Link href={href} key={label} className="admin-stat"><Icon size={19}/><span>{label}</span><b>{value}</b><ArrowUpRight size={17}/></Link>)}</section><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">ATTENTION</p><h2>Low stock queue</h2></div><Link href="/admin/inventory">Open inventory</Link></div>{lowStock.length ? <div className="admin-table">{lowStock.slice(0, 6).map((product) => <div key={product.id}><b>{product.name}</b><span>{product.sku || "No SKU"}</span><strong>{product.stock_quantity ?? 0} left</strong></div>)}</div> : <p className="admin-empty">No low-stock items in the latest catalog response.</p>}</section></div>;
}
