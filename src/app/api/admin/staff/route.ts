import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { createStaff, listStaff, setStaffActive } from "@/lib/admin/documents";
import { canAccess, isAssignableRole } from "@/lib/admin/permissions";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    if (!canAccess(user.role, "staff")) return jsonOk({ message: "Permission denied" }, { status: 403 });
    return jsonOk({ staff: await listStaff() });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "staff")) return jsonOk({ message: user ? "Permission denied" : "Sign in required" }, { status: user ? 403 : 401 });
    const input = z.object({
      email: z.string().email().max(190),
      displayName: z.string().min(2).max(120),
      role: z.string(),
      password: z.string().min(8).max(80),
    }).parse(await request.json());
    if (!isAssignableRole(input.role)) return jsonOk({ message: "Choose a staff role. Owner accounts are not created here." }, { status: 400 });
    await createStaff({ email: input.email, displayName: input.displayName, role: input.role, password: input.password });
    await writeAudit(user.id, "staff.created", "staff", input.email.toLowerCase(), { role: input.role });
    return jsonOk({ staff: await listStaff() }, { status: 201 });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "staff")) return jsonOk({ message: user ? "Permission denied" : "Sign in required" }, { status: user ? 403 : 401 });
    const input = z.object({ id: z.number().int().positive(), active: z.boolean() }).parse(await request.json());
    await setStaffActive(input.id, input.active, user.id);
    await writeAudit(user.id, input.active ? "staff.activated" : "staff.deactivated", "staff", String(input.id), {});
    return jsonOk({ staff: await listStaff() });
  } catch (error) { return jsonError(error); }
}
