import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminBrands } from "@/lib/admin/brands";
import { getAdminProductCategories, getAdminProducts } from "@/lib/admin/commerce";

export default async function ProductsPage() {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  const [products, categories, brands] = await Promise.all([getAdminProducts(), getAdminProductCategories(), getAdminBrands().catch(() => undefined)]);
  return <ProductWorkspace initial={products} categories={categories} brands={brands} canDelete={gate.user.role === "owner"} />;
}
