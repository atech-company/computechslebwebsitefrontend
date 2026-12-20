import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { prepareProductImage } from "@/lib/admin/prepare-product-image";
import { getAdminSession } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { getStoreControlSettings } from "@/lib/admin/store-control";
import { jsonError, jsonOk } from "@/lib/api-response";
import { getServerEnv } from "@/lib/env";

export const runtime = "nodejs";

const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

export async function POST(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user || !canAccess(user.role, "products")) return jsonOk({ message: "Permission denied" }, { status: 403 });

    const form = await request.formData();
    const image = form.get("image");
    if (!(image instanceof File)) return jsonOk({ message: "Choose an image to upload." }, { status: 400 });
    const canInferImageType = (!image.type || image.type === "application/octet-stream") && allowedExtensions.has(path.extname(image.name).toLowerCase());
    if (!allowed.has(image.type) && !canInferImageType) return jsonOk({ message: "Use a JPG, PNG, WebP, or AVIF image." }, { status: 400 });
    if (image.size > 8_000_000) return jsonOk({ message: "Images must be 8 MB or smaller." }, { status: 400 });

    const settings = await getStoreControlSettings();
    const alt = image.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    const fileName = `${randomUUID()}.webp`;
    const { body, backgroundRemoved } = await prepareProductImage(
      Buffer.from(await image.arrayBuffer()),
      form.get("removeWhiteBackground") !== "false",
    );

    if (settings.wooMediaUsername && settings.wooMediaApplicationPassword) {
      const uploaded = await uploadToWordPress(settings.wooUrl, settings.wooMediaUsername, settings.wooMediaApplicationPassword, fileName, body, alt);
      return jsonOk({ image: uploaded, backgroundRemoved }, { status: 201 });
    }

    const env = getServerEnv();
    if (env.ADMIN_MEDIA_ENDPOINT && env.ADMIN_MEDIA_BUCKET && env.ADMIN_MEDIA_ACCESS_KEY_ID && env.ADMIN_MEDIA_SECRET_ACCESS_KEY && env.ADMIN_MEDIA_PUBLIC_URL) {
      const folder = new Date().toISOString().slice(0, 7);
      const key = `products/${folder}/${fileName}`;
      const client = new S3Client({ region: env.ADMIN_MEDIA_REGION, endpoint: env.ADMIN_MEDIA_ENDPOINT, forcePathStyle: false, credentials: { accessKeyId: env.ADMIN_MEDIA_ACCESS_KEY_ID, secretAccessKey: env.ADMIN_MEDIA_SECRET_ACCESS_KEY } });
      await client.send(new PutObjectCommand({ Bucket: env.ADMIN_MEDIA_BUCKET, Key: key, Body: body, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }));
      return jsonOk({ image: { src: `${env.ADMIN_MEDIA_PUBLIC_URL.replace(/\/$/, "")}/${key}`, alt }, backgroundRemoved }, { status: 201 });
    }

    const hasRemoteWriteTarget = settings.writeTargets.some((target) => target === "woocommerce" || target === "shopify");
    if (process.env.NODE_ENV !== "production" && hasRemoteWriteTarget) {
      return jsonOk({
        message: "This local file cannot be downloaded by the remote store. Add a WordPress media username and application password in Admin → Settings → Store connections, or configure S3 media storage.",
      }, { status: 409 });
    }

    const folder = new Date().toISOString().slice(0, 7);
    const publicDirectory = path.join(process.cwd(), "public", "uploads", "products", folder);
    await mkdir(publicDirectory, { recursive: true });
    await writeFile(path.join(publicDirectory, fileName), body);
    const publicPath = `/uploads/products/${folder}/${fileName}`;
    const origin = process.env.NODE_ENV === "production" ? getServerEnv().NEXT_PUBLIC_SITE_URL : new URL(request.url).origin;
    return jsonOk({ image: { src: new URL(publicPath, origin).toString(), alt }, backgroundRemoved }, { status: 201 });
  } catch (error) { return jsonError(error); }
}

async function uploadToWordPress(baseUrl: string, username: string, applicationPassword: string, fileName: string, body: Buffer, alt: string) {
  const normalizedPassword = applicationPassword.replace(/\s+/g, "");
  const authorization = `Basic ${Buffer.from(`${username}:${normalizedPassword}`).toString("base64")}`;
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/wp-json/computechs/v1/media`, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "image/webp",
      "Content-Length": String(body.byteLength),
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
    body: new Uint8Array(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  const data = await response.json().catch(() => null) as { id?: number; source_url?: string; message?: string } | null;
  if (!response.ok || !data?.id || !data.source_url) throw new Error(data?.message || `WordPress media upload failed (${response.status}). Check the application password in Settings.`);

  return { id: data.id, src: data.source_url, alt };
}
