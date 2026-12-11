import { NextResponse } from "next/server";
import { upsertGoogleCustomer, toAuthUser } from "@/lib/auth/customers";
import { exchangeGoogleCode, googleOAuthOrigin } from "@/lib/auth/google";
import { consumeOAuthState } from "@/lib/auth/request";
import { createSession } from "@/lib/auth/session";
import { localizedAuthReturnPath } from "@/lib/auth/redirect";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = googleOAuthOrigin(url.origin);
  let locale = "en";
  let source: "login" | "register" = "login";
  try {
    const state = url.searchParams.get("state");
    if (!state) {
      throw new Error("Missing OAuth state");
    }
    const consumed = await consumeOAuthState(state);
    locale = consumed.locale;
    source = consumed.source;
    const error = url.searchParams.get("error");
    if (error) {
      return NextResponse.redirect(
        new URL(`/${locale}/account/${source}?error=google_cancelled`, origin),
      );
    }
    const code = url.searchParams.get("code");
    if (!code) {
      throw new Error("Missing OAuth code");
    }
    const profile = await exchangeGoogleCode({
      origin,
      code,
      codeVerifier: consumed.codeVerifier,
    });
    const customer = await upsertGoogleCustomer(profile);
    await createSession(toAuthUser(customer));
    return NextResponse.redirect(
      new URL(localizedAuthReturnPath(locale, consumed.returnTo), origin),
    );
  } catch {
    return NextResponse.redirect(
      new URL(`/${locale}/account/${source}?error=google_failed`, origin),
    );
  }
}
