import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { getAdminOrders, updateAdminOrderStatus } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";

export async function GET() { try { if (!(await getAdminSession())) return jsonOk({ message: "Sign in required" }, { status: 401 }); return jsonOk({ orders: await getAdminOrders() }); } catch (error) { return jsonError(error); } }
export async function PATCH(request: Request) { try { const user = await getAdminSession(); if (!user || user.role === "editor") return jsonOk({ message: "Permission denied" }, { status: 403 }); const input = z.object({ id: z.number().int().positive(), status: z.string().min(2).max(30) }).parse(await request.json()); const order = await updateAdminOrderStatus(input.id, input.status); await writeAudit(user.id, "order.status.updated", "order", String(input.id), { status: input.status }); return jsonOk({ order }); } catch (error) { return jsonError(error); } }
