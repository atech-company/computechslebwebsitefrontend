import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Separator } from "@/components/ui/separator";

export async function SiteFooter({ note, supportEmail, returnsUrl, privacyUrl }: { note?: string; supportEmail?: string; returnsUrl?: string; privacyUrl?: string }) {
  const t = await getTranslations("footer");
  const tNav = await getTranslations("nav");
  const tMeta = await getTranslations("meta");
  const year = new Date().getFullYear();
  const whatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
    /[^\d]/g,
    "",
  );
  const telephone = whatsappNumber ? `+${whatsappNumber}` : null;
  const email = supportEmail || process.env.NEXT_PUBLIC_CONTACT_EMAIL || "computechs@computechs.shop";
  const returnsHref = returnsUrl && !returnsUrl.includes("wp.computechsleb.com/refund_returns-2") ? returnsUrl : "/returns";
  const privacyHref = privacyUrl && !privacyUrl.includes("wp.computechsleb.com/privacy-policy-2") ? privacyUrl : "/privacy";

  const serviceLinks = [
    { href: "/contact", label: t("shipping") },
    { href: "/contact", label: t("warranty") },
    { href: returnsHref, label: t("returns") },
    { href: privacyHref, label: t("privacy") },
    { href: "/terms", label: t("terms") },
  ];

  const exploreLinks = [
    { href: "/shop" as const, label: tNav("shop") },
    { href: "/deals" as const, label: tNav("deals") },
    { href: "/brands" as const, label: tNav("brands") },
    { href: "/ai" as const, label: "Computechs AI" },
    { href: "/about" as const, label: tNav("about") },
    { href: "/contact" as const, label: tNav("contact") },
  ];

  return (
    <footer className="content-auto-section mt-auto border-t border-border bg-surface-subtle text-foreground">
      <div className="site-container grid gap-10 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link
            href="/"
            className="inline-block text-[17px] font-semibold tracking-[0.12em] text-foreground"
          >
            COMPUTECHS
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            {t("aboutText")}
          </p>
          {telephone ? (
            <a
              href={`tel:${telephone}`}
              className="mt-3 inline-block text-sm font-medium text-accent hover:underline"
            >
              {telephone}
            </a>
          ) : null}
          <a
            href={`mailto:${email}`}
            className="mt-2 block text-sm font-medium text-accent hover:underline"
          >
            {email}
          </a>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-foreground">
            {t("about")}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {exploreLinks.map((link) => (
              <li key={`${link.href}-${link.label}`}>
                <Link
                  href={link.href}
                  className="text-sm text-muted transition-colors hover:text-accent"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t("customerService")}
          </h3>
          <ul className="mt-4 space-y-2.5">
            {serviceLinks.map((link) => (
              <li key={`${link.href}-${link.label}`}>
                {/^https?:\/\//i.test(link.href) ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-muted transition-colors hover:text-accent"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    href={link.href as "/contact" | "/returns" | "/privacy" | "/terms"}
                    className="text-sm text-muted transition-colors hover:text-accent"
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t("newsletter")}
          </h3>
          <p className="mt-4 text-sm text-muted">{tMeta("tagline")}</p>
          <form className="mt-4 flex flex-col gap-2 sm:flex-row" action="#">
            <input
              type="email"
              name="email"
              required
              placeholder={t("newsletterPlaceholder")}
              className="h-11 flex-1 rounded-xl border border-border bg-card px-4 text-sm text-foreground placeholder:text-muted focus-visible:border-accent focus-visible:outline-none"
            />
            <button
              type="submit"
              className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              {t("subscribe")}
            </button>
          </form>
        </div>
      </div>

      <Separator className="bg-border" />

      <div className="site-container flex flex-col items-center justify-between gap-2 py-6 text-xs text-muted sm:flex-row">
        <p>
          © {year} {tMeta("siteName")}. {t("rights")}
        </p>
        <p>{note?.trim() || "Lebanon · Premium electronics"}</p>
      </div>
    </footer>
  );
}
