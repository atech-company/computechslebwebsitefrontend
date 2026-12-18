/**
 * Remove only near-white pixels connected to the image boundary.
 * Keep enclosed white areas and already-transparent images unchanged.
 * Returns the number of pixels cleared; the caller can keep the original
 * when no reliable background was found.
 */
export function clearWhiteImageBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): number {
  const size = width * height;
  if (width < 3 || height < 3 || rgba.length !== size * 4) return 0;
  const isWhite = (index: number) => {
    const offset = index * 4;
    const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2];
    return rgba[offset + 3] >= 250 && Math.min(r, g, b) >= 245 &&
      Math.max(r, g, b) - Math.min(r, g, b) <= 10;
  };
  const corners = [0, width - 1, size - width, size - 1];
  if (corners.filter(isWhite).length < 3) return 0;

  const seen = new Uint8Array(size);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  const enqueue = (index: number) => {
    if (seen[index] || !isWhite(index)) return;
    seen[index] = 1;
    queue[tail++] = index;
  };
  for (let x = 0; x < width; x++) {
    enqueue(x);
    enqueue(size - width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }
  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    if (x > 0) enqueue(index - 1);
    if (x < width - 1) enqueue(index + 1);
    if (index >= width) enqueue(index - width);
    if (index < size - width) enqueue(index + width);
  }
  // Avoid removing near-blank or very tightly cropped photos.
  if (tail < size * 0.05 || tail > size * 0.95) return 0;
  for (let i = 0; i < tail; i++) rgba[queue[i] * 4 + 3] = 0;
  return tail;
}
