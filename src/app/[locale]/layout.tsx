import type { Metadata } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Script from "next/script";
import { getStorefrontConfig } from "@/lib/admin/storefront";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";
import { getServerEnv } from "@/lib/env";
import { loadMessages } from "@/i18n/load-messages";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/app-providers";
import { SiteShell } from "@/components/layout/site-shell";
import { getCategories } from "@/lib/woocommerce/products";
import { getActiveSponsorCampaign } from "@/lib/sponsor-popup-server";
import { WebMcpTools } from "@/components/agents/webmcp-tools";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const config = await getStorefrontConfig();
  if (!config?.faviconUrl) return {};
  return { icons: { icon: config.faviconUrl } };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  // The shared layout reads live WordPress categories and admin settings.
  // Defer the render until a real request; keep explicit fetch cache tags/TTLs.
  await connection();
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [messages, categories, storefront, commerce] = await Promise.all([
    loadMessages(locale),
    getCategories({ hideEmpty: true }).catch(() => []),
    getStorefrontConfig(),
    getRuntimeStoreControlSettings(),
  ]);

  const sponsorCampaign = getActiveSponsorCampaign(locale);
  const dir = locale === "ar" ? "rtl" : "ltr";
  const themeStyle = storefront ? {
    ...(storefront.accent ? { "--store-accent": storefront.accent, "--store-accent-hover": storefront.accentHover || storefront.accent } : {}),
    ...(storefront.background ? { "--store-bg": storefront.background, "--store-text": storefront.text || storefront.background } : {}),
    fontFamily: locale === "en" && storefront.fontFamily === "serif" ? "Georgia, 'Times New Roman', serif" : undefined,
  } as React.CSSProperties : undefined;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Script
        src="https://cdn.pushalert.co/unified_993d537ad5794c0a65921e6822291db8.js"
        strategy="lazyOnload"
      />
      <AppProviders>
        <WebMcpTools />
        <div lang={locale} dir={dir} data-radius={storefront?.radius} className={`${locale === "ar" ? "font-[family-name:var(--font-arabic)]" : ""} ${storefront ? "store-theme" : ""}`.trim()} style={themeStyle}>
          {storefront?.css ? <style dangerouslySetInnerHTML={{ __html: storefront.css }} /> : null}
          <SiteShell
            cartEnabled={commerce.primarySource === "woocommerce"}
            categories={categories}
            locale={locale}
            sponsorCampaign={sponsorCampaign}
            announcement={storefront?.announcement}
            logoUrl={storefront?.logoUrl}
            footerNote={storefront?.footerNote}
            supportEmail={storefront?.supportEmail}
            returnsUrl={storefront?.returnsUrl}
            privacyUrl={storefront?.privacyUrl}
            seasonalEnabled={storefront ? storefront.seasonalDecorations : true}
            whatsappUrl={getServerEnv().NEXT_PUBLIC_WHATSAPP_NUMBER.replace(/[^\d]/g, "") ? `https://wa.me/${getServerEnv().NEXT_PUBLIC_WHATSAPP_NUMBER.replace(/[^\d]/g, "")}` : undefined}
          >
            {children}
          </SiteShell>
        </div>
      </AppProviders>
    </NextIntlClientProvider>
  );
}
