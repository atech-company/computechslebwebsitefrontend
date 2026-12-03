import { clearAdminSession } from "@/lib/admin/auth";
import { jsonOk } from "@/lib/api-response";

export async function POST() {
  await clearAdminSession();
  return jsonOk({ ok: true });
}
