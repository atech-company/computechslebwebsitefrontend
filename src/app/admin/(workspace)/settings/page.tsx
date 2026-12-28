import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { RecordWorkspace } from "@/components/admin/record-workspace";
import { StoreControlWorkspace } from "@/components/admin/store-control-workspace";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getDocument } from "@/lib/admin/documents";
import { getServerEnv } from "@/lib/env";
import { settingsDefaults, settingsSchema } from "@/lib/admin/theme";
import { getStoreControlAdminView } from "@/lib/admin/store-control";

export default async function SettingsPage() {
  const gate = await allowWorkspace("settings");
  if (!gate.allowed) return <AccessDenied workspace="Settings" />;
  if (!adminDatabaseConfigured()) return <div className="admin-content"><section className="admin-panel"><h2>The admin database is not configured.</h2></section></div>;
  const [document, control] = await Promise.all([getDocument("setting", "store"), getStoreControlAdminView()]);
  const parsed = settingsSchema.safeParse(document?.body || {});
  const body = parsed.success ? parsed.data : settingsDefaults;
  const wordpress = `${getServerEnv().WOOCOMMERCE_URL.replace(/\/$/, "")}/wp-admin`;
  return <div className="admin-content space-y-6"><StoreControlWorkspace initial={control}/><section className="admin-panel"><p className="admin-kicker">WOOCOMMERCE STAYS LIVE</p><h2>Shipping, tax, and payments</h2><p className="admin-empty">Gateway health and plugin rules stay in WordPress until that plugin exposes an API. <a href={wordpress}>Open WordPress Admin</a></p><p className="admin-empty">Shipping note: {body.shippingNote || "Not set."} Tax note: {body.taxNote || "Not set."} Payment note: {body.paymentNote || "Not set."}</p></section><RecordWorkspace kind="setting" records={[{ key: "store", title: "Store profile", status: document?.status || "draft", body }]} fields={[{ name: "storeName", label: "Store name" }, { name: "supportEmail", label: "Support email" }, { name: "seoTitle", label: "Default SEO title" }, { name: "seoDescription", label: "Default SEO description" }, { name: "returnsUrl", label: "Returns URL" }, { name: "privacyUrl", label: "Privacy URL" }, { name: "shippingNote", label: "Shipping note", kind: "textarea" }, { name: "taxNote", label: "Tax note", kind: "textarea" }, { name: "paymentNote", label: "Payment note", kind: "textarea" }]} /></div>;
}
