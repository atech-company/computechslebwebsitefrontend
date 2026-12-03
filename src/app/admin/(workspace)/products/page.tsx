import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminProducts } from "@/lib/admin/commerce";

export default async function ProductsPage() {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  return <ProductWorkspace initial={await getAdminProducts()} />;
}
