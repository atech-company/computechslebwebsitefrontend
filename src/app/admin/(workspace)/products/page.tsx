import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminProductPage } from "@/lib/admin/commerce";

export default async function ProductsPage() {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  // Taxonomy options are only needed when an editor is opened.
  const productPage = await getAdminProductPage();
  return <ProductWorkspace initial={productPage.products} initialPage={productPage} canDelete={gate.user.role === "owner"} />;
}
