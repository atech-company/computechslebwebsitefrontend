import "server-only";
import { randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv } from "@/lib/env";

const allowed = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["image/avif", "avif"]]);
export function mediaConfigured() { const env = getServerEnv(); return Boolean(env.ADMIN_MEDIA_ENDPOINT && env.ADMIN_MEDIA_BUCKET && env.ADMIN_MEDIA_ACCESS_KEY_ID && env.ADMIN_MEDIA_SECRET_ACCESS_KEY && env.ADMIN_MEDIA_PUBLIC_URL); }
export async function signMediaUpload(input: { name: string; type: string; size: number }) { const env = getServerEnv(); const ext = allowed.get(input.type); if (!ext) throw new Error("Use a JPG, PNG, WebP, or AVIF image."); if (input.size > 8_000_000) throw new Error("Images must be 8 MB or smaller."); if (!mediaConfigured()) throw new Error("Object storage is not configured."); const key = `page-builder/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`; const client = new S3Client({ region: env.ADMIN_MEDIA_REGION, endpoint: env.ADMIN_MEDIA_ENDPOINT, forcePathStyle: false, credentials: { accessKeyId: env.ADMIN_MEDIA_ACCESS_KEY_ID, secretAccessKey: env.ADMIN_MEDIA_SECRET_ACCESS_KEY } }); const uploadUrl = await getSignedUrl(client, new PutObjectCommand({ Bucket: env.ADMIN_MEDIA_BUCKET, Key: key, ContentType: input.type, CacheControl: "public, max-age=31536000, immutable" }), { expiresIn: 300 }); return { uploadUrl, publicUrl: `${env.ADMIN_MEDIA_PUBLIC_URL.replace(/\/$/, "")}/${key}` }; }
