import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { BrandWorkspace } from "@/components/admin/brand-workspace";
import { getAdminBrands } from "@/lib/admin/brands";

export default async function BrandsAdminPage() {
  const gate = await allowWorkspace("brands");
  if (!gate.allowed) return <AccessDenied workspace="Brands" />;
  let brands: Awaited<ReturnType<typeof getAdminBrands>>;
  try {
    brands = await getAdminBrands();
  } catch (error) {
    return <div className="admin-content"><section className="admin-panel"><h2 className="text-lg font-semibold">Brands unavailable</h2><p className="admin-empty mt-3">{error instanceof Error ? error.message : "Could not load brands."}</p></section></div>;
  }
  return <BrandWorkspace initial={brands} />;
}
