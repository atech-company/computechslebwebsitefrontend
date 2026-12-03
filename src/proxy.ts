import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";

const intlMiddleware = createMiddleware(routing);

function homepageMarkdown(origin: string, locale: string) {
  const isArabic = locale === "ar";
  if (isArabic) {
    return `# كمبيوتركس

كمبيوتركس متجر إلكترونيات في لبنان لأجهزة اللابتوب وقطع الكمبيوتر والشاشات والطابعات ثلاثية الأبعاد والملحقات.

## روابط أساسية

- [المتجر](${origin}/ar/shop)
- [العروض](${origin}/ar/deals)
- [العلامات التجارية](${origin}/ar/brands)
- [من نحن](${origin}/ar/about)
- [تواصل معنا](${origin}/ar/contact)

الأسعار والمخزون مصدرهما كتالوج WooCommerce المباشر ويجب التحقق منهما قبل تأكيد التوفر.
`;
  }

  return `# Computechs

Computechs Technology is a Lebanon electronics retailer for laptops, PC components, monitors, 3D printers, and accessories.

## Key pages

- [Shop](${origin}/en/shop)
- [Deals](${origin}/en/deals)
- [Brands](${origin}/en/brands)
- [About](${origin}/en/about)
- [Contact](${origin}/en/contact)

Prices and availability come from the live WooCommerce catalog and should be verified before confirming stock.
`;
}

export default function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.toLowerCase() || "";
  if (host.startsWith("admin.")) {
    const target = request.nextUrl.clone();
    if (!target.pathname.startsWith("/admin")) {
      target.pathname = target.pathname === "/" ? "/admin" : `/admin${target.pathname}`;
      return NextResponse.rewrite(target);
    }
  }
  if (request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/")) {
    return NextResponse.next();
  }
  const accept = request.headers.get("accept") || "";
  const match = request.nextUrl.pathname.match(/^\/(en|ar)\/?$/);
  const isRoot = request.nextUrl.pathname === "/";

  if (
    request.method === "GET" &&
    accept.toLowerCase().includes("text/markdown") &&
    (match || isRoot)
  ) {
    const locale = match?.[1] || "en";
    return new Response(homepageMarkdown(request.nextUrl.origin, locale), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Language": locale,
        "Cache-Control": "public, max-age=300",
        Vary: "Accept",
      },
    });
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/", "/(ar|en)/:path*", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
