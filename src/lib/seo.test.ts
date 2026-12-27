import { describe, expect, it } from "vitest";
import { categorySeoDescription } from "./seo";

describe("category search descriptions", () => {
  it("provides a concise laptop summary instead of a product excerpt", () => {
    const text = categorySeoDescription({ slug: "laptops", name: "Laptops", description: "" }, "Laptops", "en");
    expect(text).toContain("laptops for work, study, and gaming");
    expect(text).toContain("Computechs Lebanon");
  });

  it("uses meaningful category copy and falls back when it is empty", () => {
    expect(categorySeoDescription({ slug: "monitors", name: "Monitors", description: "<p>Browse high-resolution monitors for work, play, and design at every desk.</p>" }, "Monitors", "en"))
      .toContain("Browse high-resolution monitors");
    expect(categorySeoDescription({ slug: "monitors", name: "Monitors", description: "" }, "Monitors", "en"))
      .toContain("Browse Monitors");
  });
});
