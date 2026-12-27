import sharp from "sharp";

export async function renderProductShareImage(input: Buffer, width: number, height: number): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize(width, height, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
}
