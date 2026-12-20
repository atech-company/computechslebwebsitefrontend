import { describe, expect, it } from "vitest";
import { reorderProductImages } from "./product-gallery-order";

describe("product gallery order", () => {
  it("sets a new cover and preserves image metadata and source order", () => {
    const images = [{ id: 1, alt: "Front" }, { id: 2, alt: "Side" }, { id: 3, alt: "Rear" }];
    expect(reorderProductImages(images, 2, 0)).toEqual([images[2], images[0], images[1]]);
    expect(images.map((image) => image.id)).toEqual([1, 2, 3]);
  });
  it("moves earlier and later to their final positions", () => {
    expect(reorderProductImages(["a", "b", "c", "d"], 0, 3)).toEqual(["b", "c", "d", "a"]);
    expect(reorderProductImages(["a", "b", "c", "d"], 2, 1)).toEqual(["a", "c", "b", "d"]);
  });
  it("does not alter the gallery for invalid or identical positions", () => {
    const images = ["a", "b"];
    for (const [from, to] of [[-1, 0], [0, 2], [0, 0], [0.5, 1], [0, NaN]]) {
      expect(reorderProductImages(images, from, to)).toBe(images);
    }
    expect(reorderProductImages([], 0, 0)).toEqual([]);
  });
});
