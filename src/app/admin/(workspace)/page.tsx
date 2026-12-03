import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Boxes, FilePenLine, ReceiptText } from "lucide-react";
import { getAdminOrders, getAdminProducts } from "@/lib/admin/commerce";

export default async function AdminOverviewPage() {
  const [ordersResult, productsResult] = await Promise.allSettled([getAdminOrders(), getAdminProducts()]);
  const orders = ordersResult.status === "fulfilled" ? ordersResult.value : [];
  const products = productsResult.status === "fulfilled" ? productsResult.value : [];
  const lowStock = products.filter((item) => item.manage_stock && (item.stock_quantity ?? 0) <= 3);
  const gross = orders.filter((item) => ["processing", "completed"].includes(item.status)).reduce((sum, item) => sum + Number(item.total || 0), 0);
  const cards = [["Orders today", String(orders.length), ReceiptText, "/admin/orders"], ["Low stock", String(lowStock.length), AlertTriangle, "/admin/inventory"], ["Catalog items", String(products.length), Boxes, "/admin/products"], ["Storefront pages", "Editor", FilePenLine, "/admin/pages"]] as const;
  return <div className="admin-content space-y-7"><section className="admin-hero"><div><p className="admin-kicker">TODAY AT COMPUTECHS</p><h2>Everything is in motion.</h2><p>Orders, stock, and storefront publishing in one focused workspace.</p></div><div className="admin-revenue"><small>Recent order value</small><b>${gross.toFixed(2)}</b><span>Live WooCommerce data</span></div></section><section className="admin-stat-grid">{cards.map(([label, value, Icon, href]) => <Link href={href} key={label} className="admin-stat"><Icon size={19}/><span>{label}</span><b>{value}</b><ArrowUpRight size={17}/></Link>)}</section><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">ATTENTION</p><h2>Low stock queue</h2></div><Link href="/admin/inventory">Open inventory</Link></div>{lowStock.length ? <div className="admin-table">{lowStock.slice(0, 6).map((product) => <div key={product.id}><b>{product.name}</b><span>{product.sku || "No SKU"}</span><strong>{product.stock_quantity ?? 0} left</strong></div>)}</div> : <p className="admin-empty">No low-stock items in the latest catalog response.</p>}</section></div>;
}
