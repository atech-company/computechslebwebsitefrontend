import { requireAdmin } from "@/lib/admin/auth";
import { canAccess, type Workspace } from "@/lib/admin/permissions";

export async function allowWorkspace(workspace: Workspace) {
  const user = await requireAdmin();
  return { user, allowed: canAccess(user.role, workspace) };
}

export function AccessDenied({ workspace }: { workspace: string }) {
  return <div className="admin-content"><section className="admin-panel admin-denied"><p className="admin-kicker">RESTRICTED</p><h2>This workspace is outside your role.</h2><p>{workspace} stays with the roles that are allowed to change it. Ask the store owner if your job needs access.</p></section></div>;
}
