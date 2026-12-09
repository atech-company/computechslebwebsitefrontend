import { phoneDevOtpEnabled, twilioConfigured } from "@/lib/auth/config";
import { AuthError } from "@/lib/auth/errors";
import { sendTransactionalSms } from "@/lib/notifications/twilio";

export async function sendOtpSms(phone: string, otp: string): Promise<void> {
  if (!twilioConfigured()) {
    if (phoneDevOtpEnabled()) return;
    throw new AuthError(
      "Phone verification is not configured. Add Twilio credentials.",
      503,
      "sms_not_configured",
    );
  }

  try {
    await sendTransactionalSms(
      phone,
      `Your Computechs verification code is ${otp}`,
    );
  } catch {
    throw new AuthError(
      "Could not send the verification SMS. Try again.",
      502,
      "sms_failed",
    );
  }
}
