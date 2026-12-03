import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { getAdminCustomers } from "@/lib/admin/commerce";

export default async function CustomersPage() {
  const gate = await allowWorkspace("customers");
  if (!gate.allowed) return <AccessDenied workspace="Customers" />;
  const customers = await getAdminCustomers();
  return <div className="admin-content"><section className="admin-panel overflow-hidden"><div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE</p><h2>Customers</h2></div><span className="text-sm text-slate-500">Latest {customers.length}</span></div><div className="admin-table admin-orders-table">{customers.map((customer) => <div key={customer.id}><b>#{customer.id}</b><span>{customer.first_name} {customer.last_name}<small>{customer.email}</small></span><span>{customer.orders_count} orders</span><span>Total spent</span><strong>${customer.total_spent}</strong></div>)}</div></section></div>;
}
