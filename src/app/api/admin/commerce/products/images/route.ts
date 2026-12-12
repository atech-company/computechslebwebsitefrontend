import { randomUUID } from "crypto";
import { mkdir } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { getAdminSession } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getServerEnv } from "@/lib/env";

export const runtime = "nodejs";

const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 });

    const form = await request.formData();
    const image = form.get("image");
    if (!(image instanceof File)) return jsonOk({ message: "Choose an image to upload." }, { status: 400 });
    if (!allowed.has(image.type)) return jsonOk({ message: "Use a JPG, PNG, WebP, or AVIF image." }, { status: 400 });
    if (image.size > 8_000_000) return jsonOk({ message: "Images must be 8 MB or smaller." }, { status: 400 });

    const folder = new Date().toISOString().slice(0, 7);
    const fileName = `${randomUUID()}.webp`;
    const publicDirectory = path.join(process.cwd(), "public", "uploads", "products", folder);
    await mkdir(publicDirectory, { recursive: true });
    await sharp(Buffer.from(await image.arrayBuffer()))
      .rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 88 })
      .toFile(path.join(publicDirectory, fileName));

    const publicPath = `/uploads/products/${folder}/${fileName}`;
    const src = new URL(publicPath, getServerEnv().NEXT_PUBLIC_SITE_URL).toString();
    const alt = image.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    return jsonOk({ image: { src, alt } }, { status: 201 });
  } catch (error) { return jsonError(error); }
}
