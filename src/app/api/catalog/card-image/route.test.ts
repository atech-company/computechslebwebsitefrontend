import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const prepare = vi.hoisted(() => vi.fn());
vi.mock("@/lib/admin/prepare-product-image", () => ({ prepareProductImage: prepare }));

const source = "https://wp.computechsleb.com/wp-content/uploads/2026/12/laptop.jpg";
const request = (src: string) => new Request("https://computechsleb.com/api/catalog/card-image?src=" + encodeURIComponent(src));
const photo = () => new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "image/jpeg" } });

afterEach(() => { vi.unstubAllGlobals(); vi.resetAllMocks(); });

describe("existing product card image fallback", () => {
  it("rejects non-upload and external URLs before fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const url of [
      "https://example.org/laptop.jpg",
      "http://wp.computechsleb.com/wp-content/uploads/laptop.jpg",
      "https://wp.computechsleb.com/wp-admin/laptop.jpg",
      "https://wp.computechsleb.com/wp-content/uploads/laptop.svg",
      "https://wp.computechsleb.com/wp-content/uploads/%2e%2e/laptop.jpg",
    ]) expect((await GET(request(url))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("returns a cacheable transparent derivative without altering original media", async () => {
    const fetchMock = vi.fn().mockResolvedValue(photo());
    vi.stubGlobal("fetch", fetchMock);
    prepare.mockResolvedValue({ body: Buffer.from([4, 5, 6]), backgroundRemoved: true });
    const response = await GET(request(source));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(fetchMock.mock.calls[0][1].redirect).toBe("error");
    expect(prepare).toHaveBeenCalledWith(Buffer.from([1, 2, 3]), true, 720);
  });
  it("leaves photos without detected background unchanged", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(photo()));
    prepare.mockResolvedValue({ body: Buffer.from([4]), backgroundRemoved: false });
    expect((await GET(request(source))).status).toBe(204);
  });
  it("does not process failed upstream responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    expect((await GET(request(source))).status).toBe(502);
    expect(prepare).not.toHaveBeenCalled();
  });
});
