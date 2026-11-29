import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/api-response";
import { normalizePhone } from "@/lib/auth/phone";
import { requireSessionUser, createSession } from "@/lib/auth/session";
import { toAuthUser, updateCustomerAccount } from "@/lib/auth/customers";

const billingSchema = z.object({
  first_name: z.string().trim().max(80).optional(),
  last_name: z.string().trim().max(80).optional(),
  company: z.string().trim().max(120).optional(),
  address_1: z.string().trim().max(190).optional(),
  address_2: z.string().trim().max(190).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  postcode: z.string().trim().max(30).optional(),
  country: z.string().trim().length(2).optional(),
  phone: z.string().trim().max(24).optional(),
});

const schema = z.object({
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  phone: z.string().trim().max(24).optional(),
  billing: billingSchema.optional(),
});

export async function PUT(request: Request) {
  try {
    const session = await requireSessionUser();
    const parsed = schema.parse(await request.json());
    const rawPhone = parsed.phone ?? parsed.billing?.phone;
    const phone = rawPhone ? normalizePhone(rawPhone) : undefined;
    const customer = await updateCustomerAccount(session.id, {
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      phone,
      billing: parsed.billing
        ? { ...parsed.billing, ...(phone ? { phone } : {}) }
        : undefined,
    });
    const user = toAuthUser(customer);
    await createSession(user);
    return jsonOk({ user, billing: customer.billing || {} });
  } catch (error) {
    return jsonError(error);
  }
}
