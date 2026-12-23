import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const publicRef = z.string().max(600).refine((value) => value === "" || value.startsWith("/") || value.startsWith("https://"), "Use a site path or an https URL.");

export const themeSchema = z.object({
  logoUrl: publicRef.default(""),
  faviconUrl: publicRef.default(""),
  colorPrimary: hex.default("#2563eb"),
  colorAccent: hex.default("#1d4ed8"),
  colorBackground: hex.default("#f8fafc"),
  colorText: hex.default("#0f172a"),
  fontFamily: z.enum(["default", "serif"]).default("default"),
  radius: z.enum(["sharp", "rounded", "pill"]).default("rounded"),
  announcement: z.string().max(180).default(""),
  footerNote: z.string().max(240).default(""),
  seasonalDecorations: z.boolean().default(true),
  seasonalTheme: z.enum(["none", "christmas"]).default("christmas"),
  seasonalStart: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/).default(""),
  seasonalEnd: z.string().regex(/^$|^\d{4}-\d{2}-\d{2}$/).default(""),
});

export type ThemeTokens = z.infer<typeof themeSchema>;
export const themeDefaults: ThemeTokens = themeSchema.parse({});

export const templateNames = ["product", "category", "collection"] as const;
export type TemplateName = (typeof templateNames)[number];

export const CHANNELS = [
  { key: "whatsapp", name: "WhatsApp", detail: "Catalog messages stay off until a WhatsApp Business account is approved." },
  { key: "meta", name: "Facebook / Instagram", detail: "Shop sync stays off until Meta app review and a catalog ID are supplied." },
  { key: "google", name: "Google Merchant", detail: "Product feed stays off until Merchant Center access is supplied." },
  { key: "tiktok", name: "TikTok", detail: "Catalog sync stays off until a TikTok Shop or Events API app is approved." },
  { key: "marketplace", name: "Marketplaces", detail: "No marketplace is called from this dashboard." },
  { key: "pos", name: "Point of sale", detail: "Register sync stays off until a POS account is connected by the owner." },
] as const;

export type ChannelKey = (typeof CHANNELS)[number]["key"];

export const settingsSchema = z.object({
  storeName: z.string().max(120).default("Computechs Technology"),
  supportEmail: z.string().max(160).default(""),
  seoTitle: z.string().max(180).default(""),
  seoDescription: z.string().max(320).default(""),
  returnsUrl: publicRef.default(""),
  privacyUrl: publicRef.default(""),
  shippingNote: z.string().max(500).default(""),
  taxNote: z.string().max(500).default(""),
  paymentNote: z.string().max(500).default(""),
});
export type StoreSettings = z.infer<typeof settingsSchema>;
export const settingsDefaults: StoreSettings = settingsSchema.parse({});

export const collectionSchema = z.object({
  description: z.string().max(500).default(""),
  href: publicRef.default("/shop"),
  locale: z.enum(["en", "ar", "both"]).default("both"),
});

export const campaignSchema = z.object({
  utmSource: z.string().max(80).default(""),
  utmMedium: z.string().max(80).default(""),
  utmCampaign: z.string().max(80).default(""),
  segment: z.string().max(180).default(""),
  message: z.string().max(500).default(""),
});
