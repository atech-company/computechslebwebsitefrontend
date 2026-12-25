import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { listCustomers } from "@/lib/admin/commerce-crud";
import { canManageCommerce } from "@/lib/admin/commerce-crud-schema";
import { CustomerWorkspace } from "@/components/admin/customer-workspace";

export default async function CustomersPage() {
  const gate=await allowWorkspace("customers");
  if(!gate.allowed)return <AccessDenied workspace="Customers"/>;
  const initial=await listCustomers(1,"");
  return <CustomerWorkspace initial={initial} canManage={canManageCommerce(gate.user.role)} canDelete={gate.user.role==="owner"}/>;
}
