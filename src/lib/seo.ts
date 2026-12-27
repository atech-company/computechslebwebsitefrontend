import type { Metadata } from "next";
import { stripHtml } from "@/lib/utils";

export function categorySeoDescription(category: { slug: string; name: string; description: string }, title: string, locale: string): string {
  if (category.slug.toLowerCase() === "laptops") {
    return locale === "ar"
      ? "تصفح أجهزة اللابتوب للعمل والدراسة والألعاب في كمبيوتركس لبنان، وقارن الأسعار والمواصفات وحالة التوفر."
      : "Explore laptops for work, study, and gaming at Computechs Lebanon. Compare prices, specifications, and availability.";
  }
  const supplied = stripHtml(category.description || "");
  if (supplied.length >= 40) return supplied.slice(0, 160);
  return locale === "ar"
    ? `تصفح منتجات ${title} وقارن الخيارات والأسعار لدى كمبيوتركس لبنان.`
    : `Browse ${title} and compare available options and prices at Computechs Lebanon.`;
}

export function localizedAlternates(locale: string, path: string): Metadata["alternates"] {
  const normalizedPath = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  return {
    canonical: `/${locale}${normalizedPath}`,
    languages: {
      en: `/en${normalizedPath}`,
      ar: `/ar${normalizedPath}`,
      "x-default": `/en${normalizedPath}`,
    },
  };
}
