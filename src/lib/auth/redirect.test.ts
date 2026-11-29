import { describe, expect, it } from "vitest";
import { localizedAuthReturnPath, safeAuthReturnPath } from "@/lib/auth/redirect";

describe("safeAuthReturnPath", () => {
  it("keeps internal account destinations", () => {
    expect(safeAuthReturnPath("/account/orders?from=checkout")).toBe(
      "/account/orders?from=checkout",
    );
  });

  it("blocks protocol-relative and external destinations", () => {
    expect(safeAuthReturnPath("//evil.example/path")).toBe("/account");
    expect(safeAuthReturnPath("https://evil.example/path")).toBe("/account");
    expect(safeAuthReturnPath("/\\evil.example")).toBe("/account");
  });

  it("adds a validated locale for OAuth callbacks", () => {
    expect(localizedAuthReturnPath("ar", "/account/orders")).toBe(
      "/ar/account/orders",
    );
    expect(localizedAuthReturnPath("unknown", "//evil.example")).toBe(
      "/en/account",
    );
  });
});
