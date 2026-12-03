import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { hashPassword, signPayload, verifyPassword, verifySignedPayload } from "@/lib/auth/crypto";
import { getServerEnv } from "@/lib/env";
import { ensureAdminSchema, getAdminDb } from "@/lib/admin/db";
import { ADMIN_ROLES, type AdminRole } from "@/lib/admin/permissions";

export const ADMIN_SESSION_COOKIE = "computechs_admin_session";
export type { AdminRole };
export type AdminUser = { id: number; email: string; displayName: string; role: AdminRole };
type AdminSession = AdminUser & { exp: number };

function secret() {
  const value = getServerEnv().ADMIN_SESSION_SECRET;
  if (value.length < 24) throw new Error("ADMIN_SESSION_SECRET must be at least 24 characters.");
  return value;
}

function options() {
  return { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12 };
}

export async function authenticateAdmin(email: string, password: string): Promise<AdminUser | null> {
  await ensureAdminSchema();
  const [rows] = await getAdminDb().execute<Array<RowDataPacket & { id: number; email: string; display_name: string; role: AdminRole; password_hash: string; active: number }>>(
    "SELECT id, email, display_name, role, password_hash, active FROM admin_users WHERE email = ? LIMIT 1",
    [email.toLowerCase()],
  );
  const user = rows[0];
  if (!user || !user.active || !verifyPassword(password, user.password_hash)) return null;
  return { id: Number(user.id), email: user.email, displayName: user.display_name, role: user.role };
}

export async function createAdminSession(user: AdminUser) {
  const payload: AdminSession = { ...user, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 };
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, signPayload(secret(), JSON.stringify(payload)), options());
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, "", { ...options(), maxAge: 0 });
}

export async function getAdminSession(): Promise<AdminUser | null> {
  try {
    const raw = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
    if (!raw) return null;
    const decoded = verifySignedPayload(secret(), raw);
    if (!decoded) return null;
    const parsed = JSON.parse(decoded) as AdminSession;
    if (!parsed?.id || !parsed.exp || parsed.exp * 1000 < Date.now()) return null;
    if (!ADMIN_ROLES.includes(parsed.role)) return null;
    return { id: parsed.id, email: parsed.email, displayName: parsed.displayName, role: parsed.role };
  } catch { return null; }
}

export async function requireAdmin(...roles: AdminRole[]) {
  const user = await getAdminSession();
  if (!user || (roles.length && !roles.includes(user.role))) redirect("/admin/login");
  return user;
}

export async function writeAudit(actorId: number, action: string, targetType: string, targetId: string, metadata?: unknown) {
  await ensureAdminSchema();
  await getAdminDb().execute(
    "INSERT INTO admin_audit_events (actor_id, action_name, target_type, target_id, metadata) VALUES (?, ?, ?, ?, ?)",
    [actorId, action, targetType, targetId, metadata ? JSON.stringify(metadata) : null],
  );
}

export { hashPassword };
