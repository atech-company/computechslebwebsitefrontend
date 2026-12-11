import "server-only";

import { googleOAuthConfigured } from "@/lib/auth/config";
import { AuthError } from "@/lib/auth/errors";
import { resolveGoogleOAuthOrigin } from "@/lib/auth/google-utils";
import { getServerEnv } from "@/lib/env";

export { createGooglePkce } from "@/lib/auth/google-utils";

export function googleOAuthOrigin(requestOrigin: string): string {
  return resolveGoogleOAuthOrigin({
    requestOrigin,
    siteUrl: getServerEnv().NEXT_PUBLIC_SITE_URL,
    production: process.env.NODE_ENV === "production",
  });
}

export function googleRedirectUri(requestOrigin: string): string {
  return `${googleOAuthOrigin(requestOrigin)}/api/auth/google/callback`;
}

export function googleAuthorizeUrl(input: {
  origin: string;
  state: string;
  codeChallenge: string;
}): string {
  if (!googleOAuthConfigured()) {
    throw new AuthError(
      "Google sign-in is not configured.",
      503,
      "google_not_configured",
    );
  }
  const env = getServerEnv();
  const params = new URLSearchParams({
    client_id: env.AUTH_GOOGLE_CLIENT_ID.trim(),
    redirect_uri: googleRedirectUri(input.origin),
    response_type: "code",
    scope: "openid email profile",
    state: input.state,
    code_challenge: input.codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
    access_type: "online",
    include_granted_scopes: "true",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCode(input: {
  origin: string;
  code: string;
  codeVerifier: string;
}): Promise<{
  sub: string;
  email: string;
  firstName: string;
  lastName: string;
}> {
  if (!googleOAuthConfigured()) {
    throw new AuthError(
      "Google sign-in is not configured.",
      503,
      "google_not_configured",
    );
  }
  const env = getServerEnv();
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: input.code,
      client_id: env.AUTH_GOOGLE_CLIENT_ID.trim(),
      client_secret: env.AUTH_GOOGLE_CLIENT_SECRET.trim(),
      redirect_uri: googleRedirectUri(input.origin),
      grant_type: "authorization_code",
      code_verifier: input.codeVerifier,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const tokenJson = (await tokenRes.json().catch(() => null)) as {
    access_token?: string;
    error?: string;
  } | null;
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new AuthError("Google sign-in failed", 401, "google_token_failed");
  }

  const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const profile = (await userRes.json().catch(() => null)) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    given_name?: string;
    family_name?: string;
    name?: string;
  } | null;
  if (
    !userRes.ok ||
    !profile?.sub ||
    !profile.email ||
    profile.email_verified !== true
  ) {
    throw new AuthError(
      "Google did not return a verified email.",
      401,
      "google_profile_failed",
    );
  }
  const names = (profile.name || "").split(" ").filter(Boolean);
  return {
    sub: profile.sub,
    email: profile.email,
    firstName: profile.given_name || names[0] || "",
    lastName: profile.family_name || names.slice(1).join(" ") || "",
  };
}
