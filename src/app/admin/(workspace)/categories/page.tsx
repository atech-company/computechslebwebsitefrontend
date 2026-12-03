import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { getCategories } from "@/lib/woocommerce/products";

export default async function CategoriesPage() {
  const gate = await allowWorkspace("categories");
  if (!gate.allowed) return <AccessDenied workspace="Categories" />;
  const categories = await getCategories({ hideEmpty: false, perPage: 100 }).catch(() => []);
  return <div className="admin-content"><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE</p><h2>Categories</h2></div></div><p className="admin-empty">Parent and child categories stay in WooCommerce. This list is the live catalog tree.</p><div className="admin-table">{categories.map((category) => <div key={category.id}><b>{category.name}</b><span>/{category.slug}</span><strong>{category.count}</strong></div>)}</div></section></div>;
}
