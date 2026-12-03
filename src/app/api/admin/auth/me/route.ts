import { getAdminSession } from "@/lib/admin/auth";
import { jsonOk } from "@/lib/api-response";

export async function GET() {
  const user = await getAdminSession();
  return jsonOk({ user }, { status: user ? 200 : 401 });
}
