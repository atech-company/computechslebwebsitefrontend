const CONTENT = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /api/",
  "Disallow: /admin",
  "Disallow: /en/admin",
  "Disallow: /ar/admin",
  "Content-Signal: search=yes, ai-input=yes, ai-train=no",
  "",
  "Sitemap: https://computechsleb.com/sitemap.xml",
  "",
].join("\n");

export function GET() {
  return new Response(CONTENT, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
