import "server-only";

import { cache } from "react";
import { z } from "zod";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { inspectCss } from "@/lib/admin/css-policy";
import { getDocument, listDocuments, readBlocks } from "@/lib/admin/documents";
import { collectionSchema, settingsSchema, themeSchema, type TemplateName } from "@/lib/admin/theme";
import type { AdminBlock } from "@/lib/admin/pages";

function seasonalThemeIsActive(theme: z.infer<typeof themeSchema> | null) {
  if (!theme || !theme.seasonalDecorations || theme.seasonalTheme === "none") {
    return false;
  }

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Beirut",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  if (theme.seasonalStart && today < theme.seasonalStart) return false;
  if (theme.seasonalEnd && today > theme.seasonalEnd) return false;
  return true;
}

export type StorefrontConfig = {
  accent: string;
  accentHover: string;
  background: string;
  text: string;
  fontFamily: "default" | "serif";
  radius: "sharp" | "rounded" | "pill";
  logoUrl: string;
  faviconUrl: string;
  announcement: string;
  footerNote: string;
  css: string;
  supportEmail: string;
  returnsUrl: string;
  privacyUrl: string;
  seasonalDecorations: boolean;
};

export const getStorefrontConfig = cache(async (): Promise<StorefrontConfig | null> => {
  if (!adminDatabaseConfigured()) return null;
  try {
    const [themeDoc, codeDoc, settingsDoc] = await Promise.all([
      getDocument("theme", "global"),
      getDocument("code", "storefront"),
      getDocument("setting", "store"),
    ]);
    const theme = themeDoc?.status === "published" ? themeSchema.safeParse(themeDoc.body) : null;
    const settings = settingsDoc?.status === "published" ? settingsSchema.safeParse(settingsDoc.body) : null;
    const cssRaw = codeDoc?.status === "published" && codeDoc.body && typeof codeDoc.body === "object" && "css" in codeDoc.body ? String(codeDoc.body.css || "") : "";
    const css = inspectCss(cssRaw);
    const tokens = theme?.success ? theme.data : null;
    const profile = settings?.success ? settings.data : null;
    if (!tokens && !profile && !(css.ok && css.css)) return null;
    return {
      accent: tokens?.colorPrimary || "",
      accentHover: tokens?.colorAccent || "",
      background: tokens?.colorBackground || "",
      text: tokens?.colorText || "",
      fontFamily: tokens?.fontFamily || "default",
      radius: tokens?.radius || "rounded",
      logoUrl: tokens?.logoUrl || "",
      faviconUrl: tokens?.faviconUrl || "",
      announcement: tokens?.announcement || "",
      footerNote: tokens?.footerNote || "",
      css: css.ok ? css.css : "",
      supportEmail: profile?.supportEmail || "",
      returnsUrl: profile?.returnsUrl || "",
      privacyUrl: profile?.privacyUrl || "",
      seasonalDecorations: seasonalThemeIsActive(tokens),
    };
  } catch {
    return null;
  }
});

export async function getPublishedTemplate(template: TemplateName, locale: "en" | "ar"): Promise<AdminBlock[]> {
  if (!adminDatabaseConfigured()) return [];
  try {
    const document = await getDocument("template", `${template}:${locale}`);
    if (!document || document.status !== "published") return [];
    return readBlocks(document.body);
  } catch {
    return [];
  }
}

export async function getPublishedCollections(locale: "en" | "ar") {
  if (!adminDatabaseConfigured()) return [];
  try {
    const documents = await listDocuments("collection");
    return documents.flatMap((document) => {
      if (document.status !== "published") return [];
      const parsed = collectionSchema.safeParse(document.body);
      if (!parsed.success) return [];
      if (parsed.data.locale !== "both" && parsed.data.locale !== locale) return [];
      return [{ key: document.key, title: document.title, description: parsed.data.description, href: parsed.data.href || "/shop" }];
    });
  } catch {
    return [];
  }
}

export const templateLocale = z.enum(["en", "ar"]);
