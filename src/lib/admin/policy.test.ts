import { describe, expect, it } from "vitest";
import { inspectCss } from "@/lib/admin/css-policy";
import { canAccess } from "@/lib/admin/permissions";
import { themeSchema } from "@/lib/admin/theme";

describe("admin permissions", () => {
  it("keeps code, staff, and settings with the owner", () => {
    for (const role of ["manager", "editor", "fulfillment", "marketing", "developer"] as const) {
      expect(canAccess(role, "code")).toBe(false);
      expect(canAccess(role, "staff")).toBe(false);
      expect(canAccess(role, "settings")).toBe(false);
    }
    expect(canAccess("owner", "code")).toBe(true);
  });

  it("limits fulfillment to orders and customers", () => {
    expect(canAccess("fulfillment", "orders")).toBe(true);
    expect(canAccess("fulfillment", "customers")).toBe(true);
    expect(canAccess("fulfillment", "products")).toBe(false);
    expect(canAccess("fulfillment", "discounts")).toBe(false);
  });

  it("lets marketing manage discounts and channels, not orders", () => {
    expect(canAccess("marketing", "discounts")).toBe(true);
    expect(canAccess("marketing", "channels")).toBe(true);
    expect(canAccess("marketing", "orders")).toBe(false);
  });
});

describe("custom css policy", () => {
  it("accepts plain rules", () => {
    expect(inspectCss(".card { color: #111; padding: 12px; }")).toEqual({ ok: true, css: ".card { color: #111; padding: 12px; }" });
  });

  it("rejects scripts, imports, and external urls", () => {
    for (const sample of ["<script>alert(1)</script>", ".a{background:url(https://evil.test/x)}", "@import url(x.css);", ".a{xss:expression(alert(1))}", "</style><script>"]) {
      expect(inspectCss(sample).ok).toBe(false);
    }
  });
});

describe("theme tokens", () => {
  it("fills defaults and rejects unsafe asset urls", () => {
    expect(themeSchema.parse({}).colorPrimary).toBe("#2563eb");
    expect(themeSchema.parse({}).seasonalTheme).toBe("christmas");
    expect(themeSchema.safeParse({ seasonalStart: "12/01/2026" }).success).toBe(false);
    expect(themeSchema.safeParse({ seasonalStart: "2026-12-01", seasonalEnd: "2026-12-26" }).success).toBe(true);
    expect(themeSchema.safeParse({ logoUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});
