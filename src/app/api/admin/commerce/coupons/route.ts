import { z } from "zod";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { getAdminCoupons, saveAdminCoupon } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";
const schema = z.object({ code: z.string().trim().min(3).max(80).regex(/^[a-zA-Z0-9_-]+$/), amount: z.string().regex(/^\d+(\.\d{1,2})?$/), discount_type: z.enum(["percent", "fixed_cart", "fixed_product"]), description: z.string().max(500).optional(), date_expires: z.string().datetime().nullable().optional() });
export async function GET() { try { const user = await getAdminSession(); if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 }); if (!canAccess(user.role, "discounts")) return jsonOk({ message: "Permission denied" }, { status: 403 }); return jsonOk({ coupons: await getAdminCoupons() }); } catch (error) { return jsonError(error); } }
export async function POST(request: Request) { try { const user = await getAdminSession(); if (!user || !canAccess(user.role, "discounts")) return jsonOk({ message: "Permission denied" }, { status: 403 }); const coupon = await saveAdminCoupon(schema.parse(await request.json())); await writeAudit(user.id, "coupon.created", "coupon", String(coupon.id), { code: coupon.code }); return jsonOk({ coupon }, { status: 201 }); } catch (error) { return jsonError(error); } }
