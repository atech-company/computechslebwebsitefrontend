import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getProductBySlug } from "@/lib/woocommerce/products";

export const alt = "Computechs product image";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";
export const revalidate = 120;
export const runtime = "nodejs";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export default async function OpenGraphImage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);

  const cover = product?.images[0] ?? product?.image;
  if (cover) {
    const source = await fetch(cover.src).catch(() => null);

    if (source?.ok) {
      const input = Buffer.from(await source.arrayBuffer());
      const image = await sharp(input)
        .rotate()
        .resize(size.width, size.height, {
          fit: "contain",
          background: "#ffffff",
        })
        .flatten({ background: "#ffffff" })
        .png({ compressionLevel: 9 })
        .toBuffer();

      return new Response(new Uint8Array(image), {
        headers: {
          "Content-Type": contentType,
          "Cache-Control":
            "public, max-age=0, s-maxage=120, stale-while-revalidate=86400",
        },
      });
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          padding: "36px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#0f172a",
            fontSize: 72,
            fontWeight: 700,
            letterSpacing: "0.12em",
          }}
        >
          COMPUTECHS
        </div>
      </div>
    ),
    size,
  );
}
