import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api-response";
import { authenticateAdmin, createAdminSession } from "@/lib/admin/auth";

const schema = z.object({ email: z.string().trim().email().max(190), password: z.string().min(8).max(160) });

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const user = await authenticateAdmin(input.email, input.password);
    if (!user) return jsonOk({ message: "Incorrect email or password." }, { status: 401 });
    await createAdminSession(user);
    return jsonOk({ user });
  } catch (error) { return jsonError(error); }
}
