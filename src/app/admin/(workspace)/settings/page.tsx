import { requireAdmin } from "@/lib/admin/auth";
import { adminDatabaseConfigured } from "@/lib/admin/db";
export default async function SettingsPage() { const user = await requireAdmin("owner"); return <div className="admin-content"><section className="admin-panel admin-coming"><p className="admin-kicker">SECURITY & INTEGRATIONS</p><h2>Operations settings</h2><p>Signed in as {user.email}. Database: {adminDatabaseConfigured() ? "configured" : "not configured"}. WooCommerce payment, shipping, tax, plugin, and WordPress-user settings remain in WordPress Admin.</p></section></div>; }
