import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { getAdminCustomers } from "@/lib/admin/commerce";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const gate = await allowWorkspace("customers");
  if (!gate.allowed) return <AccessDenied workspace="Customers" />;
  const customers = await getAdminCustomers();
  const q = (await searchParams).q;
  const query = (Array.isArray(q) ? q[0] || "" : q || "").toLowerCase();
  const visible = customers.filter((customer) => `${customer.first_name} ${customer.last_name} ${customer.email}`.toLowerCase().includes(query));
  return <div className="admin-content"><section className="admin-panel overflow-hidden"><div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE</p><h2>Customers</h2></div><span className="text-sm text-slate-500">{visible.length} shown</span></div>{query ? <p className="admin-feedback">Results for “{Array.isArray(q) ? q[0] : q}”</p> : null}<div className="admin-table admin-orders-table">{visible.map((customer) => <div key={customer.id}><b>#{customer.id}</b><span>{customer.first_name} {customer.last_name}<small>{customer.email}</small></span><span>{customer.orders_count} orders</span><span>Total spent</span><strong>${customer.total_spent}</strong></div>)}</div>{!visible.length ? <p className="admin-empty">No customers matched this search.</p> : null}</section></div>;
}
