import { z } from "zod";

const serverSchema = z.object({
  WOOCOMMERCE_URL: z
    .string()
    .url()
    .default("https://wp.computechsleb.com"),
  WC_CONSUMER_KEY: z.string().optional().default(""),
  WC_CONSUMER_SECRET: z.string().optional().default(""),
  WC_WEBHOOK_SECRET: z.string().optional().default(""),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().optional().default(""),
  NEXT_PUBLIC_CONTACT_EMAIL: z
    .string()
    .email()
    .default("computechs@computechs.shop"),
  AUTH_SECRET: z.string().optional().default(""),
  AUTH_GOOGLE_CLIENT_ID: z.string().optional().default(""),
  AUTH_GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  AUTH_TWILIO_ACCOUNT_SID: z.string().optional().default(""),
  AUTH_TWILIO_AUTH_TOKEN: z.string().optional().default(""),
  AUTH_TWILIO_FROM: z.string().optional().default(""),
  ORDER_NOTIFICATION_ADMIN_PHONE: z.string().default("76349746"),
  SPONSOR_POPUP_ENABLED: z.string().optional().default(""),
  ADMIN_CAMPAIGN_TOKEN: z.string().optional().default(""),
  ADMIN_DATABASE_URL: z.string().optional().default(""),
  ADMIN_SESSION_SECRET: z.string().optional().default(""),
  ADMIN_OWNER_EMAIL: z.string().optional().default(""),
  ADMIN_OWNER_PASSWORD: z.string().optional().default(""),
  ADMIN_MEDIA_ENDPOINT: z.string().optional().default(""),
  ADMIN_MEDIA_REGION: z.string().optional().default("auto"),
  ADMIN_MEDIA_BUCKET: z.string().optional().default(""),
  ADMIN_MEDIA_ACCESS_KEY_ID: z.string().optional().default(""),
  ADMIN_MEDIA_SECRET_ACCESS_KEY: z.string().optional().default(""),
  ADMIN_MEDIA_PUBLIC_URL: z.string().optional().default(""),
  CATALOG_SOURCE: z.enum(["woocommerce", "shopify", "database"]).optional().default("woocommerce"),
  CATALOG_CACHE_SECONDS: z.coerce.number().int().min(15).max(3600).optional().default(300),
  SHOPIFY_STORE_DOMAIN: z.string().optional().default(""),
  SHOPIFY_ADMIN_ACCESS_TOKEN: z.string().optional().default(""),
  SHOPIFY_STOREFRONT_ACCESS_TOKEN: z.string().optional().default(""),
  SHOPIFY_API_VERSION: z.string().regex(/^\d{4}-\d{2}$/).optional().default("2026-07"),
  WORDPRESS_MEDIA_USERNAME: z.string().optional().default(""),
  WORDPRESS_MEDIA_APPLICATION_PASSWORD: z.string().optional().default(""),
  OPENROUTER_API_KEY: z.string().optional().default(""),
  OPENROUTER_MODEL: z.string().optional().default("google/gemini-2.5-flash"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse({
    WOOCOMMERCE_URL: process.env.WOOCOMMERCE_URL,
    WC_CONSUMER_KEY: process.env.WC_CONSUMER_KEY,
    WC_CONSUMER_SECRET: process.env.WC_CONSUMER_SECRET,
    WC_WEBHOOK_SECRET: process.env.WC_WEBHOOK_SECRET,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_GOOGLE_CLIENT_ID: process.env.AUTH_GOOGLE_CLIENT_ID,
    AUTH_GOOGLE_CLIENT_SECRET: process.env.AUTH_GOOGLE_CLIENT_SECRET,
    AUTH_TWILIO_ACCOUNT_SID: process.env.AUTH_TWILIO_ACCOUNT_SID,
    AUTH_TWILIO_AUTH_TOKEN: process.env.AUTH_TWILIO_AUTH_TOKEN,
    AUTH_TWILIO_FROM: process.env.AUTH_TWILIO_FROM,
    ORDER_NOTIFICATION_ADMIN_PHONE:
      process.env.ORDER_NOTIFICATION_ADMIN_PHONE,
    SPONSOR_POPUP_ENABLED: process.env.SPONSOR_POPUP_ENABLED,
    ADMIN_CAMPAIGN_TOKEN: process.env.ADMIN_CAMPAIGN_TOKEN,
    ADMIN_DATABASE_URL: process.env.ADMIN_DATABASE_URL,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    ADMIN_OWNER_EMAIL: process.env.ADMIN_OWNER_EMAIL,
    ADMIN_OWNER_PASSWORD: process.env.ADMIN_OWNER_PASSWORD,
    ADMIN_MEDIA_ENDPOINT: process.env.ADMIN_MEDIA_ENDPOINT,
    ADMIN_MEDIA_REGION: process.env.ADMIN_MEDIA_REGION,
    ADMIN_MEDIA_BUCKET: process.env.ADMIN_MEDIA_BUCKET,
    ADMIN_MEDIA_ACCESS_KEY_ID: process.env.ADMIN_MEDIA_ACCESS_KEY_ID,
    ADMIN_MEDIA_SECRET_ACCESS_KEY: process.env.ADMIN_MEDIA_SECRET_ACCESS_KEY,
    ADMIN_MEDIA_PUBLIC_URL: process.env.ADMIN_MEDIA_PUBLIC_URL,
    CATALOG_SOURCE: process.env.CATALOG_SOURCE,
    CATALOG_CACHE_SECONDS: process.env.CATALOG_CACHE_SECONDS,
    SHOPIFY_STORE_DOMAIN: process.env.SHOPIFY_STORE_DOMAIN,
    SHOPIFY_ADMIN_ACCESS_TOKEN: process.env.SHOPIFY_ADMIN_ACCESS_TOKEN,
    SHOPIFY_STOREFRONT_ACCESS_TOKEN: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN,
    SHOPIFY_API_VERSION: process.env.SHOPIFY_API_VERSION,
    WORDPRESS_MEDIA_USERNAME: process.env.WORDPRESS_MEDIA_USERNAME,
    WORDPRESS_MEDIA_APPLICATION_PASSWORD: process.env.WORDPRESS_MEDIA_APPLICATION_PASSWORD,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    OPENROUTER_MODEL: process.env.OPENROUTER_MODEL,
  });
  if (!parsed.success) {
    throw new Error(
      `Invalid environment: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }
  cached = parsed.data;
  return cached;
}

export function hasWcRestCredentials(): boolean {
  const env = getServerEnv();
  return Boolean(env.WC_CONSUMER_KEY && env.WC_CONSUMER_SECRET);
}

export function storeApiBase(): string {
  return `${getServerEnv().WOOCOMMERCE_URL.replace(/\/$/, "")}/wp-json/wc/store/v1`;
}

export function restApiBase(): string {
  return `${getServerEnv().WOOCOMMERCE_URL.replace(/\/$/, "")}/wp-json/wc/v3`;
}
