const blocked = [
  /<\/?\s*style/i,
  /<\s*\/?\s*[a-z!]/i,
  /javascript\s*:/i,
  /expression\s*\(/i,
  /@import/i,
  /@charset/i,
  /-moz-binding/i,
  /behavior\s*:/i,
  /url\s*\(/i,
];

export function inspectCss(css: string): { ok: true; css: string } | { ok: false; message: string } {
  const trimmed = css.trim();
  if (trimmed.length > 20000) return { ok: false, message: "CSS is limited to 20,000 characters." };
  if (blocked.some((rule) => rule.test(trimmed))) {
    return { ok: false, message: "Scripts, HTML, imports, and external URLs are blocked. Keep this file to plain CSS rules." };
  }
  return { ok: true, css: trimmed };
}
