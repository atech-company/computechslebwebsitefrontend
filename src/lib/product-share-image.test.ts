import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { renderProductShareImage } from "@/lib/product-share-image";

describe("renderProductShareImage", () => {
  it("keeps transparent product pixels and transparent padding", async () => {
    const product = await sharp({
      create: { width: 40, height: 40, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
    })
      .composite([{ input: { create: { width: 20, height: 20, channels: 4, background: "#ff0000" } }, left: 10, top: 10 }])
      .png()
      .toBuffer();

    const output = await renderProductShareImage(product, 120, 63);
    const { data, info } = await sharp(output).raw().toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => [...data.subarray((y * info.width + x) * info.channels, (y * info.width + x + 1) * info.channels)];

    expect(info.channels).toBe(4);
    expect(pixel(0, 0)[3]).toBe(0);
    expect(pixel(60, 31)).toEqual([255, 0, 0, 255]);
  });
});
