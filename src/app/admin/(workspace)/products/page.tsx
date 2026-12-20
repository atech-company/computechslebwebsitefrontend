import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminBrands } from "@/lib/admin/brands";
import { getAdminProductCategories, getAdminProductPage } from "@/lib/admin/commerce";

export default async function ProductsPage() {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  const [productPage, categories, brands] = await Promise.all([getAdminProductPage(), getAdminProductCategories(), getAdminBrands().catch(() => undefined)]);
  return <ProductWorkspace initial={productPage.products} initialPage={productPage} categories={categories} brands={brands} canDelete={gate.user.role === "owner"} />;
}
