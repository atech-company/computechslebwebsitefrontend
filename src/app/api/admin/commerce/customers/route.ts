import { getAdminSession } from "@/lib/admin/auth";
import { getAdminCustomers } from "@/lib/admin/commerce";
import { jsonError, jsonOk } from "@/lib/api-response";
export async function GET() { try { if (!(await getAdminSession())) return jsonOk({ message: "Sign in required" }, { status: 401 }); return jsonOk({ customers: await getAdminCustomers() }); } catch (error) { return jsonError(error); } }
