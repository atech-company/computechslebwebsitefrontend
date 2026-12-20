/** Move an image to its final zero-based gallery position without mutating the input. */
export function reorderProductImages<T>(images: T[], from: number, to: number): T[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) ||
      from < 0 || to < 0 || from >= images.length || to >= images.length || from === to) {
    return images;
  }
  const next = [...images];
  const [image] = next.splice(from, 1);
  next.splice(to, 0, image);
  return next;
}
