import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminProductCategories, getAdminProducts } from "@/lib/admin/commerce";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  const q = (await searchParams).q;
  const [products, categories] = await Promise.all([getAdminProducts(), getAdminProductCategories()]);
  return <ProductWorkspace initial={products} categories={categories} initialQuery={Array.isArray(q) ? q[0] || "" : q || ""} />;
}
