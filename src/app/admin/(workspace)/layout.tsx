import { AdminShell } from "@/components/admin/admin-shell";
import { PageTransition } from "@/components/layout/page-transition";
import { requireAdmin } from "@/lib/admin/auth";
import { getServerEnv } from "@/lib/env";

export const metadata = { title: "Computechs Operations", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const wpAdminUrl = `${getServerEnv().WOOCOMMERCE_URL.replace(/\/$/, "")}/wp-admin`;
  return <AdminShell user={user} wpAdminUrl={wpAdminUrl}><PageTransition>{children}</PageTransition></AdminShell>;
}
