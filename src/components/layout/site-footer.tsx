import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Separator } from "@/components/ui/separator";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const tNav = await getTranslations("nav");
  const tMeta = await getTranslations("meta");
  const year = new Date().getFullYear();

  const serviceLinks = [
    { href: "/shipping" as const, label: t("shipping") },
    { href: "/warranty" as const, label: t("warranty") },
    { href: "/returns" as const, label: t("returns") },
    { href: "/privacy" as const, label: t("privacy") },
    { href: "/terms" as const, label: t("terms") },
  ];

  const exploreLinks = [
    { href: "/shop" as const, label: tNav("shop") },
    { href: "/deals" as const, label: tNav("deals") },
    { href: "/brands" as const, label: tNav("brands") },
    { href: "/about" as const, label: tNav("about") },
    { href: "/contact" as const, label: tNav("contact") },
  ];

  return (
    <footer className="content-auto-section mt-auto border-t border-black/10 bg-[#f5f5f7] text-[#424245] dark:border-white/10 dark:bg-[#161617] dark:text-[#d2d2d7]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <Link
            href="/"
            className="inline-block text-[17px] font-semibold tracking-[0.12em] text-[#1d1d1f] dark:text-[#f5f5f7]"
          >
            COMPUTECHS
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
            {t("aboutText")}
          </p>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            {t("about")}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-[#6e6e73] transition hover:text-[#0071e3] dark:text-[#a1a1a6] dark:hover:text-[#2997ff]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            {t("customerService")}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {serviceLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-[#6e6e73] transition hover:text-[#0071e3] dark:text-[#a1a1a6] dark:hover:text-[#2997ff]"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
            {t("newsletter")}
          </h3>
          <p className="mt-4 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">{tMeta("tagline")}</p>
          <form className="mt-4 flex flex-col gap-2 sm:flex-row" action="#">
            <input
              type="email"
              name="email"
              required
              placeholder={t("newsletterPlaceholder")}
              className="h-11 flex-1 rounded-full border border-[#d2d2d7] bg-white px-4 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus-visible:border-[#0071e3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0071e3]/15 dark:border-[#48484a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]"
            />
            <button
              type="submit"
              className="h-11 rounded-full bg-[#0071e3] px-5 text-sm font-semibold text-white transition hover:bg-[#0077ed]"
            >
              {t("subscribe")}
            </button>
          </form>
        </div>
      </div>

      <Separator className="bg-black/10 dark:bg-white/10" />

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-[#86868b] sm:flex-row sm:px-6 lg:px-8">
        <p>
          © {year} {tMeta("siteName")}. {t("rights")}
        </p>
        <p>Lebanon · Premium electronics</p>
      </div>
    </footer>
  );
}
