import { describe, expect, it } from "vitest";
import { catalogSearchTerm, isTechnologyQuestion, wantsStoreProducts } from "@/lib/ai/tech-scope";

describe("technology-only assistant scope", () => {
  it("accepts relevant hardware questions in English and Arabic", () => {
    expect(isTechnologyQuestion("Which laptop is best for university? ")).toBe(true);
    expect(isTechnologyQuestion("كم رام يحتاج اللابتوب للألعاب؟")).toBe(true);
    expect(isTechnologyQuestion("How much is it?", ["Tell me about Dell laptops"])).toBe(true);
  });

  it("rejects unrelated or creative requests", () => {
    expect(isTechnologyQuestion("What is the weather tomorrow?")).toBe(false);
    expect(isTechnologyQuestion("Write a poem about a laptop")).toBe(false);
    expect(isTechnologyQuestion("Tell me a joke about a computer")).toBe(false);
  });

  it("uses broad catalog terms instead of the whole natural-language question", () => {
    expect(catalogSearchTerm("Which Dell laptop is good for studying? ")).toBe("dell");
    expect(catalogSearchTerm("Should I upgrade my RAM? ")).toBeNull();
    expect(wantsStoreProducts("Which Dell laptop is good for studying?")).toBe(true);
    expect(wantsStoreProducts("How much RAM do I need for gaming?")).toBe(false);
  });
});
