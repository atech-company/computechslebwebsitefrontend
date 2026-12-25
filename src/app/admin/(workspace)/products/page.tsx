import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { ProductWorkspace } from "@/components/admin/product-workspace";
import { getAdminProductPage } from "@/lib/admin/commerce";
import { getStoreControlSettings } from "@/lib/admin/store-control";
import Link from "next/link";

export default async function ProductsPage() {
  const gate = await allowWorkspace("products");
  if (!gate.allowed) return <AccessDenied workspace="Products" />;
  const settings = await getStoreControlSettings();
  if (settings.primarySource === "shopify" && !settings.shopifyAdminAccessToken) {
    return (
      <div className="admin-content">
        <section className="admin-panel space-y-3">
          <h2>Shopify product management</h2>
          <p className="admin-empty">Your storefront uses the Storefront API token. Add an Admin API token to manage Shopify products here.</p>
          {gate.user.role === "owner" ? <Link className="admin-quiet" href="/admin/settings#store-control">Open store connections</Link> : null}
        </section>
      </div>
    );
  }
  // Taxonomy options are only needed when an editor is opened.
  const productPage = await getAdminProductPage();
  return <ProductWorkspace initial={productPage.products} initialPage={productPage} canDelete={gate.user.role === "owner"} />;
}
