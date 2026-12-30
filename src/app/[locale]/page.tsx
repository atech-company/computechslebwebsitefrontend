import Image from "next/image";
import { Suspense } from "react";
import type { Metadata, ResolvingMetadata } from "next";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HomeHero } from "@/components/homepage/hero";
import { CategoryShowcase } from "@/components/homepage/category-showcase";
import { SectionHeading } from "@/components/homepage/section-heading";
import { ProductGrid } from "@/components/products/product-grid";
import { FadeIn } from "@/components/animations/fade-in";
export const revalidate = 300;
import { RecentlyViewedSection } from "@/components/homepage/recently-viewed";
import { PublishedBlocks } from "@/components/homepage/published-blocks";
import {
  getBrands,
  getCategories,
  getProducts,
} from "@/lib/woocommerce/products";
import { readCampaignFile } from "@/lib/homepage/campaign-admin";
import { resolveHeroSlides } from "@/lib/homepage/hero-slides";
import homepage from "../../../content/homepage.json";
import { getServerEnv } from "@/lib/env";
import { localizedAlternates } from "@/lib/seo";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";

type Props = { params: Promise<{ locale: string }> };

const SOCIAL_PROFILES = [
  "https://www.facebook.com/profile.php?id=100068050546097",
  "https://www.instagram.com/computechs_technology/",
  "https://www.tiktok.com/@computechs_technology",
];

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { locale } = await params;
  const [t, inherited] = await Promise.all([getTranslations({ locale }), parent]);
  const siteName = t("meta.siteName");
  const title = `${t("home.heading")} | ${siteName}`;
  const description = t("home.description");
  return {
    title: { absolute: title },
    description,
    alternates: localizedAlternates(locale, ""),
    openGraph: {
      type: "website",
      title,
      description,
      siteName,
      url: `/${locale}`,
      locale: locale === "ar" ? "ar_LB" : "en_LB",
      alternateLocale: locale === "ar" ? "en_LB" : "ar_LB",
      images: inherited.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: inherited.twitter?.images,
    },
  };
}

export default async function HomePage({ params }: Props) {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const nav = await getTranslations("nav");
  const isArabic = locale === "ar";

  const commerceRequest = getRuntimeStoreControlSettings();
  const [dealsResult, featuredResult, categoriesResult, brandsResult] = await Promise.allSettled([
    getProducts({ onSale: true, perPage: 8, orderby: "date", order: "desc" }),
    getProducts({ perPage: 16, orderby: "popularity", order: "desc" }),
    getCategories({ hideEmpty: true }),
    getBrands(),
  ]);

  const emptyProducts: Awaited<ReturnType<typeof getProducts>> = { products: [], total: 0, totalPages: 0 };
  const deals = dealsResult.status === "fulfilled" ? dealsResult.value : emptyProducts;
  const featured = featuredResult.status === "fulfilled" ? featuredResult.value : emptyProducts;
  const categories = categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
  const brands = brandsResult.status === "fulfilled" ? brandsResult.value : [];
  const catalogUnavailable = [dealsResult, featuredResult, categoriesResult, brandsResult].some((result) => result.status === "rejected");

  const useWooCampaigns = (await commerceRequest).primarySource === "woocommerce";
  const campaignFile = useWooCampaigns ? await readCampaignFile().catch(() => undefined) : undefined;
  const hero = useWooCampaigns ? resolveHeroSlides({
    deals: deals.products,
    featured: featured.products,
    ctaFallback: t("shopNow"),
    locale,
    file: campaignFile,
  }) : null;
  const topCategories = categories.filter((c) => c.parent === 0).slice(0, 8);
  const dealIds = new Set(deals.products.map((product) => product.id));
  const featuredProducts = featured.products
    .filter((product) => !dealIds.has(product.id))
    .slice(0, 10);
  const env = getServerEnv();
  const site = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER.replace(/[^\d]/g, "");
  const telephone = whatsappNumber ? `+${whatsappNumber}` : undefined;
  const organization = {
    "@type": "OnlineStore",
    "@id": `${site}/#organization`,
    name: "Computechs Technology",
    alternateName: ["Computechs", "ComputechsLeb"],
    url: site,
    logo: `${site}/computechs-logo.png`,
    description: t("description"),
    email: env.NEXT_PUBLIC_CONTACT_EMAIL,
    areaServed: { "@type": "Country", name: "Lebanon" },
    sameAs: SOCIAL_PROFILES,
    ...(telephone
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            telephone,
            contactType: "customer service",
            areaServed: "LB",
            availableLanguage: ["English", "Arabic"],
          },
        }
      : {
          contactPoint: {
            "@type": "ContactPoint",
            email: env.NEXT_PUBLIC_CONTACT_EMAIL,
            contactType: "customer service",
            areaServed: "LB",
            availableLanguage: ["English", "Arabic"],
          },
        }),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "WebSite",
        "@id": `${site}/#website`,
        url: site,
        name: "Computechs",
        alternateName: ["Computechs Lebanon", "ComputechsLeb"],
        publisher: { "@id": `${site}/#organization` },
        inLanguage: ["en", "ar"],
        potentialAction: {
          "@type": "SearchAction",
          target: `${site}/${locale}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebPage",
        "@id": `${site}/${locale}#webpage`,
        url: `${site}/${locale}`,
        name: t("heading"),
        description: t("description"),
        isPartOf: { "@id": `${site}/#website` },
        about: { "@id": `${site}/#organization` },
        inLanguage: locale,
      },
      {
        "@type": "ItemList",
        name: locale === "ar" ? "فئات المنتجات" : "Product categories",
        itemListElement: topCategories.map((category, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: category.name,
          url: `${site}/${locale}/category/${category.slug}`,
        })),
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {hero?.slides.length ? (
        <div className="bg-surface-subtle">
          <div className="site-container pt-4 sm:pt-6">
            <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("heading")}
            </h1>
            <p className="mt-1 text-sm text-muted sm:text-base">{t("intro")}</p>
          </div>
          <CategoryShowcase slides={hero.slides} locale={locale} />
        </div>
      ) : (
        <section className="site-container py-5 sm:py-8">
          <div className="storefront-edge bg-midnight px-6 py-10 text-white sm:px-10 sm:py-14">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
              {t("heading")}
            </h1>
            <p className="mt-2">{t("intro")}</p>
            <Link href="/shop" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-electric px-4 font-medium">{t("shopNow")}</Link>
          </div>
          {topCategories.length ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {topCategories.map((category) => (
                <Link key={category.id} href={`/category/${category.slug}`} className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium hover:text-accent">{category.name}</Link>
              ))}
            </div>
          ) : null}
        </section>
      )}
      {catalogUnavailable ? <p role="status" className="site-container py-4 text-center text-sm text-muted">{locale === "ar" ? "بعض المنتجات غير متاحة مؤقتاً. يرجى المحاولة مجدداً." : "Some catalog sections are temporarily unavailable. Please try again shortly."}</p> : null}

      {deals.products.length ? <section className="content-auto-section bg-surface-subtle py-10 lg:py-16">
        <div className="site-container">
          <FadeIn>
            <SectionHeading
              title={t("todaysDeals")}
              href="/deals"
              actionLabel={t("viewAll")}
            />
            <ProductGrid products={deals.products} locale={locale} />
          </FadeIn>
        </div>
      </section> : null}

      {hero?.slides.length ? <section className="site-container content-auto-section py-8 sm:py-12">
        <div className="storefront-edge overflow-hidden border border-border">
          <HomeHero
            slides={hero.slides}
            settings={hero.settings}
            browseLabel={t("explore")}
          />
        </div>
      </section> : null}

      <Suspense fallback={null}>
        <PublishedBlocks locale={locale as "en" | "ar"} />
      </Suspense>

      <section className="site-container content-auto-section py-10 lg:py-16">
        <FadeIn>
          <SectionHeading
            title={t("featured")}
            href="/shop"
            actionLabel={t("viewAll")}
          />
          <ProductGrid products={featuredProducts} locale={locale} />
        </FadeIn>
      </section>

      {useWooCampaigns ? <section className="site-container content-auto-section grid gap-4 py-10 md:grid-cols-3">
        {homepage.promoBanners.map((banner, index) => (
          <Link
            key={banner.title}
            href={banner.href}
            className={`premium-surface premium-interactive p-7 ${index === 0 ? "bg-slate-950 text-white dark:bg-slate-900" : index === 1 ? "border-accent bg-accent text-white" : ""}`}
          >
            <h3 className="text-2xl font-semibold">{isArabic ? banner.titleAr : banner.title}</h3>
            <p className="mt-2 text-sm opacity-80">{isArabic ? banner.subtitleAr : banner.subtitle}</p>
          </Link>
        ))}
      </section> : null}

      <section className="site-container content-auto-section py-10 lg:py-16">
        <FadeIn>
          <SectionHeading
            title={t("shopByBrand")}
            href="/brands"
            actionLabel={t("viewAll")}
          />
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
            {brands.slice(0, 12).map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="premium-surface premium-interactive flex aspect-square items-center justify-center p-4"
              >
                {brand.image?.src ? (
                  <Image
                    src={brand.image.src}
                    alt={brand.name}
                    width={96}
                    height={96}
                    className="object-contain"
                  />
                ) : (
                  <span className="text-center text-sm font-medium">
                    {brand.name}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </FadeIn>
      </section>

      <RecentlyViewedSection title={t("recentlyViewed")} />

      <section className="site-container content-auto-section py-10 lg:py-16">
        <FadeIn>
          <SectionHeading title={t("whyTitle")} href="/contact" actionLabel={nav("contact")} />
          <p className="mb-8 max-w-2xl text-muted">{t("whySubtitle")}</p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {homepage.why.map((item) => (
              <div
                key={item.title}
                className="premium-surface p-6"
              >
                <h3 className="font-semibold">{isArabic ? item.titleAr : item.title}</h3>
                <p className="mt-2 text-sm text-muted">{isArabic ? item.descriptionAr : item.description}</p>
              </div>
            ))}
          </div>
        </FadeIn>
      </section>
    </div>
  );
}
