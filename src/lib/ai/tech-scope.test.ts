import { describe, expect, it } from "vitest";
import { catalogSearchTerm, isGreeting, isInventoryQuestion, isTechnologyQuestion, wantsStoreProducts } from "@/lib/ai/tech-scope";

describe("technology-only assistant scope", () => {
  it("accepts relevant hardware questions in English and Arabic", () => {
    expect(isTechnologyQuestion("Which laptop is best for university? ")).toBe(true);
    expect(isTechnologyQuestion("كم رام يحتاج اللابتوب للألعاب؟")).toBe(true);
    expect(isTechnologyQuestion("How much is it?", ["Tell me about Dell laptops"])).toBe(true);
    expect(isTechnologyQuestion("Does the cheaper one have enough memory?", ["Which Lenovo laptop is best?"])).toBe(true);
    expect(isTechnologyQuestion("Is it good for my classes?", ["Tell me about Dell laptops"])).toBe(true);
    expect(isTechnologyQuestion("What do you have gaming laptops? ")).toBe(true);
    expect(isTechnologyQuestion("Do you sell desktops? ")).toBe(true);
    expect(isTechnologyQuestion("i need t14")).toBe(true);
    expect(isTechnologyQuestion("i need latop t14")).toBe(true);
  });

  it("recognizes greetings and direct inventory questions", () => {
    expect(isGreeting("hi")).toBe(true);
    expect(isGreeting("hello! ")).toBe(true);
    expect(isGreeting("hi, is HP good?")).toBe(false);
    expect(isInventoryQuestion("what do you have gaming laptops")).toBe(true);
    expect(isInventoryQuestion("is HP good")).toBe(false);
    expect(isInventoryQuestion("i need t14")).toBe(true);
    expect(isInventoryQuestion("i need latop t14")).toBe(true);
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
    expect(catalogSearchTerm("what do you have gaming laptops")).toBe("gaming");
    expect(wantsStoreProducts("what do you have gaming laptops")).toBe(true);
    expect(catalogSearchTerm("i need latop t14")).toBe("t14");
    expect(wantsStoreProducts("i need t14")).toBe(true);
  });
});
