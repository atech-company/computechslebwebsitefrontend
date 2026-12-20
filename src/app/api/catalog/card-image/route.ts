import { prepareProductImage } from "@/lib/admin/prepare-product-image";

export const runtime = "nodejs";

const MAX_BYTES = 8_000_000;
const CACHE = "public, max-age=86400, stale-while-revalidate=604800";

function allowedSource(value: string | null): URL | null {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.origin !== "https://wp.computechsleb.com" || url.username || url.password ||
        url.search || url.hash || !url.pathname.startsWith("/wp-content/uploads/") ||
        !/\.(jpe?g|png|webp|avif)$/i.test(url.pathname)) return null;
    const decoded = decodeURIComponent(url.pathname);
    if (!decoded.startsWith("/wp-content/uploads/") || decoded.includes("\\") ||
        decoded.split("/").some(part => part === "." || part === "..") ||
        /%[a-f0-9]{2}/i.test(decoded) || /%2f|%5c/i.test(url.pathname)) return null;
    return url;
  } catch {
    return null;
  }
}

async function readBounded(response: Response): Promise<Buffer | null> {
  if (!response.body || Number(response.headers.get("content-length") || 0) > MAX_BYTES) {
    await response.body?.cancel();
    return null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, bytes);
  } finally {
    reader.releaseLock();
  }
}

/** Card-only, allowlisted image derivative. Never changes original media. */
export async function GET(request: Request) {
  const source = allowedSource(new URL(request.url).searchParams.get("src"));
  if (!source) return new Response(null, { status: 400 });
  try {
    const upstream = await fetch(source, {
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
      headers: { Accept: "image/webp,image/png,image/jpeg,image/avif" },
    });
    if (!upstream.ok || !/^image\/(jpeg|png|webp|avif)(?:;|$)/i.test(upstream.headers.get("content-type") || "")) {
      await upstream.body?.cancel();
      return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
    const input = await readBounded(upstream);
    if (!input) return new Response(null, { status: 413 });
    const result = await prepareProductImage(input, true, 720);
    if (!result.backgroundRemoved) return new Response(null, { status: 204, headers: { "Cache-Control": CACHE } });
    return new Response(new Uint8Array(result.body), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": CACHE,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
