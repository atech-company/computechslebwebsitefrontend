import { NextResponse } from "next/server";
import {
  createGooglePkce,
  googleAuthorizeUrl,
  googleOAuthOrigin,
} from "@/lib/auth/google";
import { oauthNonce } from "@/lib/auth/otp";
import { writeOAuthState } from "@/lib/auth/request";
import { assertCustomerApiReady } from "@/lib/auth/request";
import { safeAuthReturnPath } from "@/lib/auth/redirect";

export async function GET(request: Request) {
  try {
    assertCustomerApiReady();
    const url = new URL(request.url);
    const locale = url.searchParams.get("locale") === "ar" ? "ar" : "en";
    const source = url.searchParams.get("source") === "login" ? "login" : "register";
    const returnTo = safeAuthReturnPath(url.searchParams.get("next"));
    const state = oauthNonce();
    const pkce = createGooglePkce();
    await writeOAuthState({
      state,
      codeVerifier: pkce.verifier,
      locale,
      returnTo,
      source,
    });
    const origin = googleOAuthOrigin(url.origin);
    const destination = googleAuthorizeUrl({
      origin,
      state,
      codeChallenge: pkce.challenge,
    });
    return NextResponse.redirect(destination);
  } catch {
    const url = new URL(request.url);
    const locale = url.searchParams.get("locale") === "ar" ? "ar" : "en";
    const source = url.searchParams.get("source") === "login" ? "login" : "register";
    return NextResponse.redirect(
      new URL(
        `/${locale}/account/${source}?error=google_config`,
        googleOAuthOrigin(url.origin),
      ),
    );
  }
}
