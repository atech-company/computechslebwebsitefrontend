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

- [شروط الاستخدام](https://wp.computechsleb.com/terms-of-use/)
- [الخصوصية](https://wp.computechsleb.com/privacy-policy-2/)
- [الاسترجاع](https://wp.computechsleb.com/refund_returns-2/)
- [دليل الوكلاء](${origin}/llms.txt)

يجب التحقق من الأسعار والمخزون في الكتالوج قبل تأكيد التوفر.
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

- [Terms of use](https://wp.computechsleb.com/terms-of-use/)
- [Privacy policy](https://wp.computechsleb.com/privacy-policy-2/)
- [Returns and refunds](https://wp.computechsleb.com/refund_returns-2/)
- [Agent guide](${origin}/llms.txt)

Check current prices and availability in the catalog before confirming stock.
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

  const acceptsMarkdown = accept.split(",").some((entry) => {
    const [media, ...params] = entry.toLowerCase().split(";").map((part) => part.trim());
    const quality = params.find((part) => part.startsWith("q="));
    return media === "text/markdown" && (!quality || Number(quality.slice(2)) > 0);
  });
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    acceptsMarkdown &&
    (match || isRoot)
  ) {
    const locale = match?.[1] || "en";
    return new Response(request.method === "HEAD" ? null : homepageMarkdown("https://computechsleb.com", locale), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Language": locale,
        "Cache-Control": "no-store",
        Vary: "Accept",
      },
    });
  }

  const response = intlMiddleware(request);
  if (match || isRoot) {
    response.headers.append("Vary", "Accept");
  }
  return response;
}

export const config = {
  matcher: ["/", "/(ar|en)/:path*", "/((?!api|_next|_vercel|.*\\..*).*)"],
};
