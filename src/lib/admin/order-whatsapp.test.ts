import { describe, expect, it } from "vitest";
import { normalizeWhatsAppPhone, formatOrderMessage, orderWhatsAppUrl } from "./order-whatsapp";
import type { AdminOrder } from "@/lib/admin/commerce";

const order: AdminOrder = {
  id: 15, number: "15", status: "processing", date_created: "2026-12-23T10:00:00",
  total: "125.50", currency: "USD",
  billing: { first_name: "Test", last_name: "Customer", email: "test@example.com", country: "LB", address_1: "Private address" },
  payment_method_title: "Cash on delivery",
  line_items: [{ name: "Laptop & charger", quantity: 2, total: "120.00" }],
};

describe("order WhatsApp messages", () => {
  it("normalizes Lebanese local numbers when country is known", () => {
    expect(normalizeWhatsAppPhone("03 123 456", "LB")).toBe("9613123456");
    expect(normalizeWhatsAppPhone("76 123 456", "LB")).toBe("96176123456");
    expect(normalizeWhatsAppPhone("96176123456", "LB")).toBe("96176123456");
  });
  it("supports explicit international numbers and rejects ambiguous recipients", () => {
    expect(normalizeWhatsAppPhone("+33 6 12 34 56 78", "LB")).toBe("33612345678");
    expect(normalizeWhatsAppPhone("00961 3 123456")).toBe("9613123456");
    expect(normalizeWhatsAppPhone("03 123456")).toBeNull();
    expect(normalizeWhatsAppPhone("+961abc")).toBeNull();
    expect(normalizeWhatsAppPhone("+0123456789")).toBeNull();
    expect(normalizeWhatsAppPhone("123")).toBeNull();
  });
  it("uses actual order information, preserves currency and excludes address and email", () => {
    const message = formatOrderMessage(order, "en");
    expect(message).toContain("Order: #15");
    expect(message).toContain("2 × Laptop & charger");
    expect(message).toContain("USD 125.50");
    expect(message).toContain("Cash on delivery");
    expect(message).not.toContain("Private address");
    expect(message).not.toContain("test@example.com");
    expect(formatOrderMessage(order, "ar")).toContain("رقم الطلب: #15");
    expect(formatOrderMessage(order, "ar")).toContain("قيد التجهيز");
    const url = new URL(orderWhatsAppUrl("9613123456", message));
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/9613123456");
    expect(url.searchParams.get("text")).toBe(message);
    expect(() => orderWhatsAppUrl("invalid", message)).toThrow();
  });
});
