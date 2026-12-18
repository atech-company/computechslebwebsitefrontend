import { describe, expect, it } from "vitest";
import { clearWhiteImageBackground } from "./catalog-image-background";

function sample() {
  const rgba = new Uint8ClampedArray(7 * 7 * 4).fill(255);
  for (let y = 2; y <= 4; y++) {
    for (let x = 2; x <= 4; x++) {
      if (x === 3 && y === 3) continue;
      const i = (y * 7 + x) * 4;
      rgba[i] = rgba[i + 1] = rgba[i + 2] = 30;
    }
  }
  return rgba;
}

describe("catalog image background", () => {
  it("clears boundary-connected white but preserves enclosed white and product colors", () => {
    const rgba = sample();
    expect(clearWhiteImageBackground(rgba, 7, 7)).toBe(40);
    expect(rgba[3]).toBe(0);
    expect(rgba[(3 * 7 + 3) * 4 + 3]).toBe(255);
    expect(Array.from(rgba.slice((2 * 7 + 2) * 4, (2 * 7 + 2) * 4 + 4))).toEqual([30, 30, 30, 255]);
  });

  it("leaves transparent and colored background photos unchanged", () => {
    const transparent = sample();
    transparent[3] = transparent[(7 - 1) * 4 + 3] = 0;
    const colored = new Uint8ClampedArray(7 * 7 * 4);
    for (let i = 0; i < colored.length; i += 4) {
      colored[i] = 70; colored[i + 1] = 120; colored[i + 2] = 180; colored[i + 3] = 255;
    }
    for (const input of [transparent, colored]) {
      const before = input.slice();
      expect(clearWhiteImageBackground(input, 7, 7)).toBe(0);
      expect(input).toEqual(before);
    }
  });

  it("keeps blank white images rather than hiding them", () => {
    const rgba = new Uint8ClampedArray(7 * 7 * 4).fill(255);
    expect(clearWhiteImageBackground(rgba, 7, 7)).toBe(0);
    expect(rgba[3]).toBe(255);
  });
});
