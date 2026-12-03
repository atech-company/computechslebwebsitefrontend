import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata = { title: "Computechs Operations", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <AdminShell user={user}>{children}</AdminShell>;
}
