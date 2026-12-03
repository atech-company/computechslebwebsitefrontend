import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { getAdminOrders, updateAdminOrderStatus } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET() { try { const user = await getAdminSession(); if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 }); if (!canAccess(user.role, "orders")) return jsonOk({ message: "Permission denied" }, { status: 403 }); return jsonOk({ orders: await getAdminOrders() }); } catch (error) { return jsonError(error); } }
export async function PATCH(request: Request) { try { const user = await getAdminSession(); if (!user || !canAccess(user.role, "orders")) return jsonOk({ message: "Permission denied" }, { status: 403 }); const input = z.object({ id: z.number().int().positive(), status: z.string().min(2).max(30) }).parse(await request.json()); const order = await updateAdminOrderStatus(input.id, input.status); await writeAudit(user.id, "order.status.updated", "order", String(input.id), { status: input.status }); return jsonOk({ order }); } catch (error) { return jsonError(error); } }
