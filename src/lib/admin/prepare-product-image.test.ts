import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { prepareProductImage } from "./prepare-product-image";

async function fixture(background: "white" | "colored" | "transparent") {
  const size = 40;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const subject = x >= 10 && x < 30 && y >= 10 && y < 30;
      const whiteDetail = subject && x >= 17 && x < 23 && y >= 17 && y < 23;
      const color = whiteDetail ? [255, 255, 255] : subject ? [30, 30, 30] :
        background === "colored" ? [40, 120, 180] : [255, 255, 255];
      pixels[index] = color[0];
      pixels[index + 1] = color[1];
      pixels[index + 2] = color[2];
      pixels[index + 3] = background === "transparent" && !subject ? 0 : 255;
    }
  }
  return sharp(pixels, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();
}

async function readAlpha(body: Buffer, x: number, y: number) {
  const { data, info } = await sharp(body).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return data[(y * info.width + x) * info.channels + 3];
}

describe("prepareProductImage", () => {
  it("saves transparent WebP and keeps the enclosed white product detail", async () => {
    const result = await prepareProductImage(await fixture("white"));
    expect(result.backgroundRemoved).toBe(true);
    expect((await sharp(result.body).metadata()).format).toBe("webp");
    expect(await readAlpha(result.body, 0, 0)).toBe(0);
    expect(await readAlpha(result.body, 12, 12)).toBe(255);
    expect(await readAlpha(result.body, 20, 20)).toBe(255);
  });
  it("honors the keep-background option", async () => {
    const result = await prepareProductImage(await fixture("white"), false);
    expect(result.backgroundRemoved).toBe(false);
    expect(await readAlpha(result.body, 0, 0)).toBe(255);
  });
  it("does not remove colored backgrounds", async () => {
    const result = await prepareProductImage(await fixture("colored"));
    expect(result.backgroundRemoved).toBe(false);
    expect(await readAlpha(result.body, 0, 0)).toBe(255);
  });
  it("preserves existing transparency", async () => {
    const result = await prepareProductImage(await fixture("transparent"));
    expect(result.backgroundRemoved).toBe(false);
    expect(await readAlpha(result.body, 0, 0)).toBe(0);
    expect(await readAlpha(result.body, 20, 20)).toBe(255);
  });
});
