import { getAdminSession } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { getDashboardSnapshot } from "@/lib/admin/dashboard";
import { jsonOk, jsonError } from "@/lib/api-response";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({message:"Sign in required"},{status:401});
    if (!canAccess(user.role,"analytics")) return jsonOk({message:"Permission denied"},{status:403});
    return jsonOk(await getDashboardSnapshot(),{headers:{"Cache-Control":"private, no-store"}});
  } catch(error){return jsonError(error);}
}
