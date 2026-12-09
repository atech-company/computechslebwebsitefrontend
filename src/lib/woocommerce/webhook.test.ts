import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyWooWebhookSignature } from "@/lib/woocommerce/webhook";

describe("verifyWooWebhookSignature", () => {
  it("accepts the WooCommerce HMAC SHA-256 signature", () => {
    const body = JSON.stringify({ id: 123, status: "processing" });
    const secret = "webhook-secret";
    const signature = createHmac("sha256", secret)
      .update(body)
      .digest("base64");

    expect(verifyWooWebhookSignature(body, signature, secret)).toBe(true);
  });

  it("rejects invalid and malformed signatures", () => {
    expect(verifyWooWebhookSignature("{}", "not-valid", "secret")).toBe(false);
    expect(verifyWooWebhookSignature("{}", null, "secret")).toBe(false);
  });
});
