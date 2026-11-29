export function safeAuthReturnPath(
  value: string | null | undefined,
  fallback = "/account",
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\") || /[\u0000-\u001f]/.test(value)) return fallback;
  try {
    const parsed = new URL(value, "https://auth.local");
    if (parsed.origin !== "https://auth.local") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function localizedAuthReturnPath(locale: string, returnTo: string): string {
  const safeLocale = locale === "ar" ? "ar" : "en";
  const safeReturn = safeAuthReturnPath(returnTo);
  return `/${safeLocale}${safeReturn === "/" ? "" : safeReturn}`;
}
