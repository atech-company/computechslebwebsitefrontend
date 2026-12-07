import { createHash, randomBytes } from "node:crypto";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function resolveGoogleOAuthOrigin(input: {
  requestOrigin: string;
  siteUrl: string;
  production: boolean;
}): string {
  const requestUrl = new URL(input.requestOrigin);
  if (!input.production && LOCAL_HOSTS.has(requestUrl.hostname)) {
    return requestUrl.origin;
  }
  return new URL(input.siteUrl).origin;
}

export function createGooglePkce(): {
  verifier: string;
  challenge: string;
} {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}
