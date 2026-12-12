import {
  Activity,
  Bell,
  Building2,
  Calculator,
  ChevronRight,
  CreditCard,
  FileText,
  Globe2,
  Languages,
  MapPin,
  PackageCheck,
  Palette,
  Share2,
  ShoppingCart,
  Server,
  Truck,
  Users,
} from "lucide-react";
import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { RecordWorkspace } from "@/components/admin/record-workspace";
import { StoreControlWorkspace } from "@/components/admin/store-control-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getDocument } from "@/lib/admin/documents";
import { getStoreControlAdminView } from "@/lib/admin/store-control";
import { settingsDefaults, settingsSchema } from "@/lib/admin/theme";

type SettingsItem = {
  title: string;
  description: string;
  href: string;
  icon: typeof Building2;
  external?: boolean;
};

export default async function SettingsPage() {
  const gate = await allowWorkspace("settings");
  if (!gate.allowed) return <AccessDenied workspace="Settings" />;
  if (!adminDatabaseConfigured()) {
    return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  }

  const [document, storeControl] = await Promise.all([getDocument("setting", "store"), getStoreControlAdminView()]);
  const parsed = settingsSchema.safeParse(document?.body || {});
  const body = parsed.success ? parsed.data : settingsDefaults;
  const wordpress = `${storeControl.wooUrl.replace(/\/$/, "")}/wp-admin`;
  const commerce = `${wordpress}/admin.php?page=wc-settings`;

  const groups: Array<{ title: string; items: SettingsItem[] }> = [
    {
      title: "Organization",
      items: [
        { title: "Store connections", description: "WooCommerce, Shopify, database, synchronization, and cache", href: "#store-control", icon: Server },
        { title: "Store details", description: "Store name, contact details, SEO defaults, and policies", href: "#store-profile", icon: Building2 },
        { title: "Users and permissions", description: "Staff accounts, roles, and workspace access", href: "/admin/staff", icon: Users },
        { title: "Locations", description: "Inventory locations and the default selling location", href: `${commerce}&tab=general`, icon: MapPin, external: true },
      ],
    },
    {
      title: "Selling",
      items: [
        { title: "Payments", description: "Payment methods, gateways, and payout configuration", href: `${commerce}&tab=checkout`, icon: CreditCard, external: true },
        { title: "Checkout", description: "Customer checkout and order processing preferences", href: `${commerce}&tab=advanced`, icon: ShoppingCart, external: true },
        { title: "Shipping and delivery", description: "Shipping zones, methods, rates, and fulfillment", href: `${commerce}&tab=shipping`, icon: Truck, external: true },
        { title: "Taxes and duties", description: "Tax calculation, rates, and display settings", href: `${commerce}&tab=tax`, icon: Calculator, external: true },
        { title: "Inventory", description: "Stock management, thresholds, and notifications", href: `${commerce}&tab=products&section=inventory`, icon: PackageCheck, external: true },
      ],
    },
    {
      title: "Channels and storefront",
      items: [
        { title: "Apps and sales channels", description: "WhatsApp, Meta, Google Merchant, TikTok, and POS", href: "/admin/channels", icon: Share2 },
        { title: "Online store", description: "Brand, theme, templates, and storefront appearance", href: "/admin/theme", icon: Palette },
        { title: "Domains and URLs", description: "Primary storefront domain and WordPress endpoints", href: `${wordpress}/options-general.php`, icon: Globe2, external: true },
        { title: "Languages", description: "English and Arabic storefront content", href: "/admin/pages", icon: Languages },
      ],
    },
    {
      title: "Operations",
      items: [
        { title: "Notifications", description: "Order emails and WooCommerce notification templates", href: `${commerce}&tab=email`, icon: Bell, external: true },
        { title: "Policies", description: "Returns, privacy, shipping, tax, and payment notes", href: "#store-profile", icon: FileText },
        { title: "Activity log", description: "Review administrative changes made by staff", href: "/admin/activity", icon: Activity },
      ],
    },
  ];

  return (
    <div className="admin-content space-y-5">
      <section className="admin-settings-summary">
        <div>
          <h2>Store settings</h2>
          <p>Manage the business, checkout, delivery, storefront, and staff from one place.</p>
        </div>
        <a href={wordpress} target="_blank" rel="noreferrer">Open WooCommerce</a>
      </section>

      <div className="admin-settings-groups">
        {groups.map((group) => (
          <section className="admin-panel admin-settings-group" key={group.title}>
            <h2>{group.title}</h2>
            <div>
              {group.items.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noreferrer" : undefined}
                  className="admin-settings-row"
                >
                  <span><item.icon size={19} /></span>
                  <i>
                    <b>{item.title}</b>
                    <small>{item.description}</small>
                  </i>
                  <ChevronRight size={17} />
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>

      <StoreControlWorkspace initial={storeControl} />

      <section id="store-profile" className="scroll-mt-20">
        <RecordWorkspace
          kind="setting"
          records={[{ key: "store", title: "Store profile", status: document?.status || "draft", body }]}
          fields={[
            { name: "storeName", label: "Store name" },
            { name: "supportEmail", label: "Support email" },
            { name: "seoTitle", label: "Default SEO title" },
            { name: "seoDescription", label: "Default SEO description" },
            { name: "returnsUrl", label: "Returns URL" },
            { name: "privacyUrl", label: "Privacy URL" },
            { name: "shippingNote", label: "Shipping note", kind: "textarea" },
            { name: "taxNote", label: "Tax note", kind: "textarea" },
            { name: "paymentNote", label: "Payment note", kind: "textarea" },
          ]}
        />
      </section>
    </div>
  );
}
