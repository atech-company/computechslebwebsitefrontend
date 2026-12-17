import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminProductCategories, getAdminProducts } from "@/lib/admin/commerce";

export default async function ProductsPage() {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  const [products, categories] = await Promise.all([getAdminProducts(), getAdminProductCategories()]);
  return <ProductWorkspace initial={products} categories={categories} />;
}
