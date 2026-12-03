import { getAdminSession } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { getAdminCustomers } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";
export async function GET() { try { const user = await getAdminSession(); if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 }); if (!canAccess(user.role, "customers")) return jsonOk({ message: "Permission denied" }, { status: 403 }); return jsonOk({ customers: await getAdminCustomers() }); } catch (error) { return jsonError(error); } }
