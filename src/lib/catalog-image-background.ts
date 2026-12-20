/**
 * Remove boundary-connected white studio backgrounds, then unmatte
 * a narrow neutral fringe to reduce white JPEG halos on dark surfaces.
 * Enclosed details, colored pixels and transparent originals are preserved.
 */
export function clearWhiteImageBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): number {
  const size = width * height;
  if (width < 3 || height < 3 || rgba.length !== size * 4) return 0;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] < 250) return 0;
  }
  const isWhite = (index: number) => {
    const offset = index * 4;
    const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2];
    return Math.min(r, g, b) >= 240 &&
      Math.max(r, g, b) - Math.min(r, g, b) <= 12;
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
  function neighbors(index: number, visit: (next: number) => void) {
    const x = index % width;
    const y = Math.floor(index / width);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || x + dx >= width ||
          y + dy < 0 || y + dy >= height) continue;
        visit(index + dy * width + dx);
      }
    }
  }
  while (head < tail) neighbors(queue[head++], enqueue);
  if (tail < size * 0.05 || tail > size * 0.95) return 0;
  // Follow gradual neutral studio shadows, stopping at sharp product edges.
  // Roll back the expansion if it would erase almost the entire image.
  const whiteTail = tail;
  tail = expandStudioShadow(rgba, width, height, seen, queue, tail);
  if (tail > size * 0.95) {
    for (let i = whiteTail; i < tail; i++) seen[queue[i]] = 0;
    tail = whiteTail;
  }
  const cleared = tail;
  for (let i = 0; i < cleared; i++) rgba[queue[i] * 4 + 3] = 0;

  // Only pale, neutral pixels in a very narrow ring around the removed
  // background are eligible. Recover color from the original white matte
  // instead of leaving opaque white JPEG/antialiasing remnants.
  const radius = Math.max(1, Math.min(4, Math.ceil(Math.max(width, height) / 450)));
  const fringe = (index: number) => {
    if (seen[index]) return;
    const offset = index * 4;
    const r = rgba[offset], g = rgba[offset + 1], b = rgba[offset + 2];
    const low = Math.min(r, g, b);
    if (low <= 180 || Math.max(r, g, b) - low > 25) return;
    const opacity = Math.max(0, Math.min(1, (240 - low) / 60));
    if (opacity >= 1) return;
    seen[index] = 1;
    queue[tail++] = index;
    rgba[offset + 3] = Math.round(rgba[offset + 3] * opacity);
    if (opacity > 0) {
      for (let channel = 0; channel < 3; channel++) {
        rgba[offset + channel] = Math.max(0, Math.min(255,
          Math.round(255 - (255 - rgba[offset + channel]) / opacity)));
      }
    }
  };
  let start = 0;
  for (let ring = 0; ring < radius; ring++) {
    const end = tail;
    for (let i = start; i < end; i++) neighbors(queue[i], fringe);
    start = end;
    if (tail === end) break;
  }
  return cleared;
}

function expandStudioShadow(rgba: Uint8ClampedArray, width: number, height: number, seen: Uint8Array, queue: Int32Array, initialTail: number): number {
  let tail=initialTail;
  let start=0;
  const radius=Math.max(3,Math.min(96,Math.ceil(Math.max(width,height)*0.065)));
  const tone=(index: number)=>Math.min(rgba[index*4],rgba[index*4+1],rgba[index*4+2]);
  function visit(parent: number, index: number) {
    if(seen[index]) return;
    const offset=index*4;
    const low=tone(index);
    const high=Math.max(rgba[offset],rgba[offset+1],rgba[offset+2]);
    if(low<175 || high-low>18 || Math.abs(tone(parent)-low)>18) return;
    seen[index]=1;
    queue[tail++]=index;
  }
  for(let ring=0;ring<radius;ring++){
    const end=tail;
    for(let i=start;i<end;i++){
      const index=queue[i], x=index%width;
      if(x>0)visit(index,index-1);
      if(x<width-1)visit(index,index+1);
      if(index>=width)visit(index,index-width);
      if(index<width*(height-1))visit(index,index+width);
    }
    start=end;
    if(tail===end)break;
  }
  return tail;
}
