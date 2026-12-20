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

  it("softens a pale JPEG fringe without changing dark or colored product pixels", () => {
    const width = 15;
    const rgba = new Uint8ClampedArray(width * width * 4).fill(255);
    for (let y = 4; y <= 10; y++) {
      for (let x = 4; x <= 10; x++) {
        const i = (y * width + x) * 4;
        const edge = x === 4 || x === 10 || y === 4 || y === 10;
        rgba[i] = rgba[i + 1] = rgba[i + 2] = edge ? 210 : 35;
      }
    }
    const colored = (4 * width + 7) * 4;
    rgba[colored] = 230; rgba[colored + 1] = 100; rgba[colored + 2] = 35;
    const enclosed = (7 * width + 7) * 4;
    rgba[enclosed] = rgba[enclosed + 1] = rgba[enclosed + 2] = 255;
    expect(clearWhiteImageBackground(rgba, width, width)).toBeGreaterThan(0);
    expect(rgba[3]).toBe(0);
    const edge = (4 * width + 5) * 4;
    expect(rgba[edge + 3]).toBe(128);
    expect(rgba[edge]).toBe(165);
    expect(rgba[(5 * width + 5) * 4 + 3]).toBe(255);
    expect(rgba[colored + 3]).toBe(255);
    expect(rgba[enclosed + 3]).toBe(255);
  });

  it("does not change an already transparent original even with white corners", () => {
    const rgba = sample();
    rgba[(7 * 3) * 4 + 3] = 0;
    const before = rgba.slice();
    expect(clearWhiteImageBackground(rgba, 7, 7)).toBe(0);
    expect(rgba).toEqual(before);
  });

  it("removes a gradual gray studio shadow while retaining a dark product", () => {
    const width = 80, height = 80;
    const rgba = new Uint8ClampedArray(width * height * 4).fill(255);
    for (let y = 20; y <= 43; y++) {
      for (let x = 20; x <= 59; x++) {
        const i = (y * width + x) * 4;
        const value = y <= 39 ? 55 : [190, 208, 226, 238][y - 40];
        rgba[i] = rgba[i + 1] = rgba[i + 2] = value;
      }
    }
    expect(clearWhiteImageBackground(rgba, width, height)).toBeGreaterThan(0);
    for (let y = 40; y <= 43; y++) expect(rgba[(y * width + 40) * 4 + 3]).toBe(0);
    expect(rgba[(39 * width + 40) * 4 + 3]).toBe(255);
  });

  it("keeps blank white images rather than hiding them", () => {
    const rgba = new Uint8ClampedArray(7 * 7 * 4).fill(255);
    expect(clearWhiteImageBackground(rgba, 7, 7)).toBe(0);
    expect(rgba[3]).toBe(255);
  });
});
