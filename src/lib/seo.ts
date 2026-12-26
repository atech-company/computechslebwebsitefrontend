import type { Metadata } from "next";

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
