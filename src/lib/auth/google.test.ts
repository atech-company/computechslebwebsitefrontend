import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createGooglePkce,
  resolveGoogleOAuthOrigin,
} from "@/lib/auth/google-utils";

describe("Google OAuth helpers", () => {
  it("uses localhost during development", () => {
    expect(
      resolveGoogleOAuthOrigin({
        requestOrigin: "http://localhost:3000",
        siteUrl: "https://computechsleb.com",
        production: false,
      }),
    ).toBe("http://localhost:3000");
  });

  it("pins non-local and production callbacks to the configured site", () => {
    expect(
      resolveGoogleOAuthOrigin({
        requestOrigin: "https://attacker.example",
        siteUrl: "https://computechsleb.com/shop",
        production: false,
      }),
    ).toBe("https://computechsleb.com");
    expect(
      resolveGoogleOAuthOrigin({
        requestOrigin: "http://localhost:3000",
        siteUrl: "https://computechsleb.com",
        production: true,
      }),
    ).toBe("https://computechsleb.com");
  });

  it("creates a valid S256 PKCE pair", () => {
    const pkce = createGooglePkce();
    const expected = createHash("sha256")
      .update(pkce.verifier)
      .digest("base64url");

    expect(pkce.verifier.length).toBeGreaterThanOrEqual(43);
    expect(pkce.challenge).toBe(expected);
  });
});
