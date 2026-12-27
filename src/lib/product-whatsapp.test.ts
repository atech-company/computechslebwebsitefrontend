import { describe, expect, it } from "vitest";
import { buildProductWhatsAppUrl } from "./product-whatsapp";

describe("product WhatsApp inquiry", () => {
  it("includes the product, page, image, and typed question", () => {
    const href = buildProductWhatsAppUrl({
      phone: "+961 70 123 456",
      productName: "Laptop & Mouse",
      productUrl: "https://computechsleb.com/en/product/laptop",
      imageUrl: "/uploads/laptop.webp",
      question: "  Does it include a charger?  ",
      locale: "en",
    });
    const url = new URL(href!);

    expect(url.origin + url.pathname).toBe("https://wa.me/96170123456");
    expect(url.searchParams.get("text")).toContain("Product: Laptop & Mouse");
    expect(url.searchParams.get("text")).toContain("Link: https://computechsleb.com/en/product/laptop");
    expect(url.searchParams.get("text")).toContain("Image: https://computechsleb.com/uploads/laptop.webp");
    expect(url.searchParams.get("text")).toContain("Question: Does it include a charger?");
  });

  it("supports Arabic and omits missing images", () => {
    const href = buildProductWhatsAppUrl({
      phone: "96170123456",
      productName: "حاسوب",
      productUrl: "https://computechsleb.com/ar/product/laptop",
      question: "هل هو متوفر؟",
      locale: "ar",
    });
    const message = new URL(href!).searchParams.get("text");

    expect(message).toContain("السؤال: هل هو متوفر؟");
    expect(message).not.toContain("الصورة:");
  });

  it("does not create a link without a WhatsApp number", () => {
    expect(buildProductWhatsAppUrl({
      phone: "",
      productName: "Laptop",
      productUrl: "https://computechsleb.com/en/product/laptop",
      question: "Available?",
      locale: "en",
    })).toBeNull();
  });
});
