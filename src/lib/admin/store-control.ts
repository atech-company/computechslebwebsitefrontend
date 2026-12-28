import "server-only";

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { cache } from "react";
import type { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { adminDatabaseConfigured, ensureAdminSchema, getAdminDb } from "@/lib/admin/db";
import { getServerEnv } from "@/lib/env";

export const commerceSources = ["woocommerce", "shopify", "database"] as const;
export type CommerceSource = (typeof commerceSources)[number];

export const storeControlSchema = z.object({
  primarySource: z.enum(commerceSources),
  writeTargets: z.array(z.enum(commerceSources)).min(1).max(3),
  syncOnSave: z.boolean(),
  cacheSeconds: z.number().int().min(15).max(3600),
  staleWhileRevalidate: z.boolean(),
  wooUrl: z.string().url(),
  wooConsumerKey: z.string().max(300),
  wooConsumerSecret: z.string().max(300),
  wooMediaUsername: z.string().max(190),
  wooMediaApplicationPassword: z.string().max(300),
  shopifyDomain: z.string().max(190),
  shopifyAdminAccessToken: z.string().max(300),
  shopifyStorefrontAccessToken: z.string().max(300),
  shopifyApiVersion: z.string().regex(/^\d{4}-\d{2}$/),
  databaseCurrency: z.string().regex(/^[A-Z]{3}$/),
  databaseCheckout: z.enum(["disabled", "whatsapp"]),
  aiApiKey: z.string().max(300),
  aiModel: z.string().trim().min(3).max(100),
});

export type StoreControlSettings = z.infer<typeof storeControlSchema>;
type SecretKey = "wooConsumerKey" | "wooConsumerSecret" | "wooMediaApplicationPassword" | "shopifyAdminAccessToken" | "shopifyStorefrontAccessToken" | "aiApiKey";
const secretKeys: SecretKey[] = ["wooConsumerKey", "wooConsumerSecret", "wooMediaApplicationPassword", "shopifyAdminAccessToken", "shopifyStorefrontAccessToken", "aiApiKey"];

function cleanShopifyDomain(value: string) {
  return value.trim().replace(/^https?:\/\//, "").replace(/\/$/, "").split("/")[0] || "";
}

function envDefaults(): StoreControlSettings {
  const env = getServerEnv();
  return {
    primarySource: env.CATALOG_SOURCE,
    writeTargets: [env.CATALOG_SOURCE],
    syncOnSave: false,
    cacheSeconds: env.CATALOG_CACHE_SECONDS,
    staleWhileRevalidate: true,
    wooUrl: env.WOOCOMMERCE_URL,
    wooConsumerKey: env.WC_CONSUMER_KEY,
    wooConsumerSecret: env.WC_CONSUMER_SECRET,
    wooMediaUsername: env.WORDPRESS_MEDIA_USERNAME,
    wooMediaApplicationPassword: env.WORDPRESS_MEDIA_APPLICATION_PASSWORD,
    shopifyDomain: cleanShopifyDomain(env.SHOPIFY_STORE_DOMAIN),
    shopifyAdminAccessToken: env.SHOPIFY_ADMIN_ACCESS_TOKEN,
    shopifyStorefrontAccessToken: env.SHOPIFY_STOREFRONT_ACCESS_TOKEN,
    shopifyApiVersion: env.SHOPIFY_API_VERSION,
    databaseCurrency: "USD",
    databaseCheckout: "whatsapp",
    aiApiKey: env.OPENROUTER_API_KEY,
    aiModel: env.OPENROUTER_MODEL,
  };
}

function encryptionKey() {
  const secret = getServerEnv().ADMIN_SESSION_SECRET;
  if (secret.length < 24) throw new Error("ADMIN_SESSION_SECRET must be configured before integration secrets can be stored.");
  return createHash("sha256").update(`store-control:${secret}`).digest();
}

function encrypt(value: string) {
  if (!value) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `enc:v1:${iv.toString("base64url")}:${cipher.getAuthTag().toString("base64url")}:${encrypted.toString("base64url")}`;
}

function decrypt(value: string) {
  if (!value.startsWith("enc:v1:")) return value;
  const [, , ivValue, tagValue, encryptedValue] = value.split(":");
  if (!ivValue || !tagValue || !encryptedValue) return "";
  try {
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivValue, "base64url"));
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(encryptedValue, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

async function storedSettings(): Promise<Partial<StoreControlSettings>> {
  if (!adminDatabaseConfigured()) return {};
  await ensureAdminSchema();
  const [rows] = await getAdminDb().query<Array<RowDataPacket & { settings_json: unknown }>>("SELECT settings_json FROM admin_store_control WHERE id = 1 LIMIT 1");
  const raw = rows[0]?.settings_json;
  const body = typeof raw === "string" ? JSON.parse(raw) as Record<string, unknown> : (raw || {}) as Record<string, unknown>;
  for (const key of secretKeys) if (typeof body[key] === "string") body[key] = decrypt(body[key] as string);
  return storeControlSchema.partial().parse(body);
}

export async function getStoreControlSettings(): Promise<StoreControlSettings> {
  const defaults = envDefaults();
  const stored = await storedSettings();
  return storeControlSchema.parse({ ...defaults, ...stored, shopifyDomain: cleanShopifyDomain(stored.shopifyDomain ?? defaults.shopifyDomain) });
}

/** Request-scoped memoization for storefront reads that may issue several WooCommerce calls. */
export const getRuntimeStoreControlSettings = cache(getStoreControlSettings);

export type StoreControlAdminView = Omit<StoreControlSettings, SecretKey> & {
  secrets: Record<SecretKey, boolean>;
  envFallbacks: Record<string, boolean>;
};

export async function getStoreControlAdminView(): Promise<StoreControlAdminView> {
  const settings = await getStoreControlSettings();
  const env = getServerEnv();
  const { wooConsumerKey, wooConsumerSecret, wooMediaApplicationPassword, shopifyAdminAccessToken, shopifyStorefrontAccessToken, aiApiKey, ...safe } = settings;
  return {
    ...safe,
    secrets: {
      wooConsumerKey: Boolean(wooConsumerKey),
      wooConsumerSecret: Boolean(wooConsumerSecret),
      wooMediaApplicationPassword: Boolean(wooMediaApplicationPassword),
      shopifyAdminAccessToken: Boolean(shopifyAdminAccessToken),
      shopifyStorefrontAccessToken: Boolean(shopifyStorefrontAccessToken),
      aiApiKey: Boolean(aiApiKey),
    },
    envFallbacks: {
      CATALOG_SOURCE: Boolean(process.env.CATALOG_SOURCE),
      WOOCOMMERCE_URL: Boolean(process.env.WOOCOMMERCE_URL),
      WC_CONSUMER_KEY: Boolean(env.WC_CONSUMER_KEY),
      WC_CONSUMER_SECRET: Boolean(env.WC_CONSUMER_SECRET),
      WORDPRESS_MEDIA_USERNAME: Boolean(env.WORDPRESS_MEDIA_USERNAME),
      WORDPRESS_MEDIA_APPLICATION_PASSWORD: Boolean(env.WORDPRESS_MEDIA_APPLICATION_PASSWORD),
      SHOPIFY_STORE_DOMAIN: Boolean(env.SHOPIFY_STORE_DOMAIN),
      SHOPIFY_ADMIN_ACCESS_TOKEN: Boolean(env.SHOPIFY_ADMIN_ACCESS_TOKEN),
      SHOPIFY_STOREFRONT_ACCESS_TOKEN: Boolean(env.SHOPIFY_STOREFRONT_ACCESS_TOKEN),
      SHOPIFY_API_VERSION: Boolean(process.env.SHOPIFY_API_VERSION),
      CATALOG_CACHE_SECONDS: Boolean(process.env.CATALOG_CACHE_SECONDS),
      ADMIN_DATABASE_URL: Boolean(env.ADMIN_DATABASE_URL),
      OPENROUTER_API_KEY: Boolean(env.OPENROUTER_API_KEY),
      OPENROUTER_MODEL: Boolean(process.env.OPENROUTER_MODEL),
    },
  };
}

export async function saveStoreControlSettings(input: StoreControlSettings, actorId: number, options: { clearAiApiKey?: boolean } = {}) {
  await ensureAdminSchema();
  const current = await getStoreControlSettings();
  const shopifyDomain = cleanShopifyDomain(input.shopifyDomain).toLowerCase();
  const sameShopifyStore = shopifyDomain === current.shopifyDomain.toLowerCase();
  const merged = storeControlSchema.parse({
    ...current,
    ...input,
    shopifyDomain,
    wooConsumerKey: input.wooConsumerKey || current.wooConsumerKey,
    wooConsumerSecret: input.wooConsumerSecret || current.wooConsumerSecret,
    wooMediaApplicationPassword: input.wooMediaApplicationPassword || current.wooMediaApplicationPassword,
    shopifyAdminAccessToken: input.shopifyAdminAccessToken || (sameShopifyStore ? current.shopifyAdminAccessToken : ""),
    shopifyStorefrontAccessToken: input.shopifyStorefrontAccessToken || (sameShopifyStore ? current.shopifyStorefrontAccessToken : ""),
    aiApiKey: options.clearAiApiKey ? "" : input.aiApiKey || current.aiApiKey,
    aiModel: input.aiModel.trim(),
  });
  if (!/^[^/\s]+\/[^/\s]+$/.test(merged.aiModel)) {
    throw new Error("Enter a full OpenRouter model ID, such as z-ai/glm-5.3:free.");
  }
  if (shopifyDomain && !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.myshopify\.com$/.test(shopifyDomain)) {
    throw new Error("Enter the store’s myshopify.com domain.");
  }
  if (merged.primarySource === "shopify") {
    const { verifyShopifyStorefront } = await import("@/lib/admin/storefront-catalog");
    await verifyShopifyStorefront(merged);
  }
  const stored: Record<string, unknown> = { ...merged };
  for (const key of secretKeys) stored[key] = encrypt(merged[key]);
  await getAdminDb().execute(
    "INSERT INTO admin_store_control (id, settings_json, updated_by) VALUES (1, ?, ?) ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json), updated_by = VALUES(updated_by)",
    [JSON.stringify(stored), actorId],
  );
  return merged;
}

export type ConnectionResult = { ok: boolean; provider: CommerceSource | "openrouter"; label: string; detail: string; latencyMs: number };

export async function testAiConnection(): Promise<ConnectionResult> {
  const settings = await getStoreControlSettings();
  const started = Date.now();
  if (!settings.aiApiKey) return { ok: false, provider: "openrouter", label: "OpenRouter is not configured", detail: "Add a standard API key and save the configuration.", latencyMs: 0 };
  try {
    const response = await fetch("https://openrouter.ai/api/v1/key", {
      headers: { Authorization: `Bearer ${settings.aiApiKey}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { ok: false, provider: "openrouter", label: "OpenRouter rejected the key", detail: response.status === 401 ? "Create a new standard API key in OpenRouter, then save it here." : `OpenRouter returned HTTP ${response.status}.`, latencyMs: Date.now() - started };
    const keyData = await response.json().catch(() => null) as { data?: { free_model_daily_requests?: { used?: number; limit?: number; remaining?: number } } } | null;
    const freeRequests = keyData?.data?.free_model_daily_requests;
    if (settings.aiModel.endsWith(":free") && freeRequests?.remaining === 0) {
      return { ok: false, provider: "openrouter", label: "Free request limit reached", detail: `OpenRouter reports ${freeRequests.used ?? 0} of ${freeRequests.limit ?? 0} free requests used today. Wait for the UTC daily reset or use a paid model.`, latencyMs: Date.now() - started };
    }
    const glm53 = settings.aiModel.startsWith("z-ai/glm-5.3");
    const completion = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.aiApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: settings.aiModel, messages: [{ role: "user", content: "Reply with OK." }], max_tokens: glm53 ? 1000 : 100, ...(glm53 ? { reasoning: { effort: "low" } } : {}) }),
      cache: "no-store",
      signal: AbortSignal.timeout(glm53 ? 60_000 : 15_000),
    });
    if (!completion.ok) {
      const status = completion.status;
      const detail = status === 401 || status === 403 ? "The key cannot make chat requests. Replace it with a standard OpenRouter API key."
        : status === 402 ? "OpenRouter rejected the request for insufficient credits or a key spending limit."
        : status === 404 ? `Model ${settings.aiModel} was not found or has no available endpoint.`
        : status === 429 ? `OpenRouter is rate limiting this key or free model. ${freeRequests?.remaining != null ? `${freeRequests.remaining} daily free requests remain; the limit may be per-minute or provider-side.` : "Try again later."}`
        : `OpenRouter rejected the chat request with HTTP ${status}.`;
      return { ok: false, provider: "openrouter", label: "Assistant model test failed", detail, latencyMs: Date.now() - started };
    }
    const body = await completion.json().catch(() => null) as { choices?: Array<{ message?: { content?: string | null } }> } | null;
    if (!body?.choices?.[0]?.message?.content?.trim()) {
      return { ok: false, provider: "openrouter", label: "Assistant model test failed", detail: "The model returned no visible answer. Try another model or test again.", latencyMs: Date.now() - started };
    }
    return { ok: true, provider: "openrouter", label: "Assistant ready", detail: `Model ${settings.aiModel} answered a test request.`, latencyMs: Date.now() - started };
  } catch {
    return { ok: false, provider: "openrouter", label: "OpenRouter connection failed", detail: "The model did not respond before the timeout, or the connection failed.", latencyMs: Date.now() - started };
  }
}

export async function testStoreConnection(provider: CommerceSource): Promise<ConnectionResult> {
  const settings = await getStoreControlSettings();
  const started = Date.now();
  try {
    if (provider === "database") {
      await ensureAdminSchema();
      const [rows] = await getAdminDb().query<Array<RowDataPacket & { total: number }>>("SELECT COUNT(*) AS total FROM admin_catalog_products");
      return { ok: true, provider, label: "Internal database connected", detail: `${Number(rows[0]?.total || 0)} local products`, latencyMs: Date.now() - started };
    }
    if (provider === "woocommerce") {
      if (!settings.wooConsumerKey || !settings.wooConsumerSecret) throw new Error("Add the WooCommerce consumer key and secret.");
      const auth = Buffer.from(`${settings.wooConsumerKey}:${settings.wooConsumerSecret}`).toString("base64");
      const response = await fetch(`${settings.wooUrl.replace(/\/$/, "")}/wp-json/wc/v3/system_status`, { headers: { Authorization: `Basic ${auth}`, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
      const data = await response.json().catch(() => null) as { environment?: { version?: string }; message?: string } | null;
      if (!response.ok) throw new Error(data?.message || `WooCommerce returned ${response.status}.`);
      return { ok: true, provider, label: "WooCommerce connected", detail: data?.environment?.version ? `WooCommerce ${data.environment.version}` : settings.wooUrl, latencyMs: Date.now() - started };
    }
    const { verifyShopifyStorefront } = await import("@/lib/admin/storefront-catalog");
    const count = await verifyShopifyStorefront(settings);
    return {
      ok: true, provider, label: "Shopify Storefront API connected",
      detail: count ? settings.shopifyDomain : "No products are published to this Storefront API channel.",
      latencyMs: Date.now() - started,
    };
  } catch (error) {
    return { ok: false, provider, label: "Connection failed", detail: error instanceof Error ? error.message : "Unknown connection error", latencyMs: Date.now() - started };
  }
}
