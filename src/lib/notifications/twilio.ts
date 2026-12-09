import "server-only";

import { getServerEnv } from "@/lib/env";

export class SmsDeliveryError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "SmsDeliveryError";
  }
}

export function transactionalSmsConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.AUTH_TWILIO_ACCOUNT_SID.trim() &&
      env.AUTH_TWILIO_AUTH_TOKEN.trim() &&
      env.AUTH_TWILIO_FROM.trim(),
  );
}

export async function sendTransactionalSms(
  to: string,
  body: string,
): Promise<void> {
  if (!transactionalSmsConfigured()) {
    throw new SmsDeliveryError(
      "Twilio SMS is not configured for order notifications.",
      503,
    );
  }

  const env = getServerEnv();
  const sid = env.AUTH_TWILIO_ACCOUNT_SID.trim();
  const auth = Buffer.from(
    `${sid}:${env.AUTH_TWILIO_AUTH_TOKEN.trim()}`,
  ).toString("base64");

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: to,
        From: env.AUTH_TWILIO_FROM.trim(),
        Body: body,
      }),
    },
  );

  if (!response.ok) {
    throw new SmsDeliveryError(
      `Twilio rejected the SMS request (${response.status}).`,
      502,
    );
  }
}
