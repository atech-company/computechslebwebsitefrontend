import sharp from "sharp";
import { clearWhiteImageBackground } from "@/lib/catalog-image-background";

/** Prepare a product upload once, before any storage provider receives it. */
export async function prepareProductImage(input: Buffer, removeWhiteBackground = true, maxDimension = 1800) {
  const image = sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: maxDimension, height: maxDimension, fit: "inside", withoutEnlargement: true, fastShrinkOnLoad: true })
    .toColourspace("srgb")
    .ensureAlpha();
  if (!removeWhiteBackground) {
    return { body: await image.webp({ quality: 82, effort: 2, smartSubsample: true }).toBuffer(), backgroundRemoved: false };
  }
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  // Do not reprocess existing transparent artwork.
  let hasTransparency = false;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) { hasTransparency = true; break; }
  }
  const pixels = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  const removed = !hasTransparency && info.channels === 4
    ? clearWhiteImageBackground(pixels, info.width, info.height)
    : 0;
  const body = await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .webp({ quality: 82, alphaQuality: 100, effort: 2, smartSubsample: true })
    .toBuffer();
  return { body, backgroundRemoved: removed > 0 };
}
