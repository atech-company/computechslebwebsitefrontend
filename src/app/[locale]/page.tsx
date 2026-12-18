import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HomeHero } from "@/components/homepage/hero";
import { CategoryShowcase } from "@/components/homepage/category-showcase";
import { SectionHeading } from "@/components/homepage/section-heading";
import { ProductGrid } from "@/components/products/product-grid";
import { FadeIn } from "@/components/animations/fade-in";
export const dynamic = "force-dynamic";
export const revalidate = 0;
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
import { getStorefrontConfig } from "@/lib/admin/storefront";

type Props = { params: Promise<{ locale: string }> };

const SOCIAL_PROFILES = [
  "https://www.facebook.com/profile.php?id=100068050546097",
  "https://www.instagram.com/computechs_technology/",
  "https://www.tiktok.com/@computechs_technology",
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isArabic = locale === "ar";
  return {
    title: isArabic
      ? "كمبيوتركس | إلكترونيات متميزة في لبنان"
      : "Computechs | Premium Electronics in Lebanon",
    description: isArabic
      ? "تسوق أجهزة اللابتوب وقطع الكمبيوتر والشاشات والتقنيات الإبداعية من كمبيوتركس لبنان."
      : "Shop laptops, PC components, monitors, and creative technology from Computechs Lebanon.",
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        ar: "/ar",
        "x-default": "/en",
      },
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  // A failed supplier request must not hide the business identity or legal links.
  const [dealsResult, featuredResult, categoriesResult, brandsResult] = await Promise.allSettled([
    getProducts({ onSale: true, perPage: 8, orderby: "date", order: "desc" }),
    getProducts({ perPage: 16, orderby: "popularity", order: "desc" }),
    getCategories({ hideEmpty: true }),
    getBrands(),
  ]);

  const emptyProducts = { products: [], total: 0, totalPages: 1 };
  const deals = dealsResult.status === "fulfilled" ? dealsResult.value : emptyProducts;
  const featured = featuredResult.status === "fulfilled" ? featuredResult.value : emptyProducts;
  const categories = categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
  const brands = brandsResult.status === "fulfilled" ? brandsResult.value : [];
  const catalogUnavailable = [dealsResult, featuredResult, categoriesResult, brandsResult].some((result) => result.status === "rejected");
  const campaignFile = await readCampaignFile().catch(() => undefined);
  const storefront = await getStorefrontConfig();
  const hero = resolveHeroSlides({
    deals: deals.products,
    featured: featured.products,
    ctaFallback: t("shopNow"),
    locale,
    file: campaignFile,
  });
  const topCategories = categories.filter((c) => c.parent === 0).slice(0, 8);
  const dealIds = new Set(deals.products.map((product) => product.id));
  const featuredProducts = featured.products
    .filter((product) => !dealIds.has(product.id))
    .slice(0, 10);
  const env = getServerEnv();
  const site = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const whatsappNumber = env.NEXT_PUBLIC_WHATSAPP_NUMBER.replace(/[^\d]/g, "");
  const telephone = whatsappNumber ? `+${whatsappNumber}` : undefined;
  const email = storefront?.supportEmail || env.NEXT_PUBLIC_CONTACT_EMAIL;
  const organization = {
    "@type": "Organization",
    "@id": `${site}/#organization`,
    name: "Computechs Technology",
    alternateName: "Computechs",
    url: site,
    logo: new URL(storefront?.logoUrl || "/computechs-logo.png", site).href,
    description:
      "Lebanon electronics retailer for laptops, PC components, monitors, 3D printers, and accessories.",
    email,
    areaServed: { "@type": "Country", name: "Lebanon" },
    sameAs: SOCIAL_PROFILES,
    ...(telephone ? { telephone } : {}),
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
            email,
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
        name: locale === "ar" ? "كمبيوتركس" : "Computechs",
        isPartOf: { "@id": `${site}/#website` },
        about: { "@id": `${site}/#organization` },
        inLanguage: locale,
      },
      ...(topCategories.length ? [{
        "@type": "ItemList",
        name: locale === "ar" ? "فئات المنتجات" : "Product categories",
        itemListElement: topCategories.map((category, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: category.name,
          url: `${site}/${locale}/category/${category.slug}`,
        })),
      }] : []),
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
      {catalogUnavailable ? <p className="site-container py-3 text-sm text-muted" role="status">{locale === "ar" ? "بعض معلومات الكتالوج غير متاحة مؤقتاً. تواصل معنا للتأكد من الأسعار والتوفر." : "Some catalog information is temporarily unavailable. Contact us to confirm prices and availability."}</p> : null}
      <CategoryShowcase slides={hero.slides} locale={locale} />

      <section className="content-auto-section bg-surface-subtle py-10 lg:py-16">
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
      </section>

      <section className="site-container content-auto-section py-8 sm:py-12">
        <div className="overflow-hidden rounded-[1.5rem] border border-border">
          <HomeHero
            slides={hero.slides}
            settings={hero.settings}
            browseLabel={t("explore")}
          />
        </div>
      </section>

      <PublishedBlocks locale={locale as "en" | "ar"} />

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

      <section className="site-container content-auto-section grid gap-4 py-10 md:grid-cols-3">
        {homepage.promoBanners.map((banner, index) => (
          <Link
            key={banner.title}
            href={banner.href}
            className={`premium-surface premium-interactive p-7 ${index === 0 ? "bg-slate-950 text-white dark:bg-slate-900" : index === 1 ? "border-accent bg-accent text-white" : ""}`}
          >
            <h3 className="text-2xl font-semibold">{banner.title}</h3>
            <p className="mt-2 text-sm opacity-80">{banner.subtitle}</p>
          </Link>
        ))}
      </section>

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
          <SectionHeading title={t("whyTitle")} />
          <p className="mb-8 max-w-2xl text-muted">{t("whySubtitle")}</p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {homepage.why.map((item) => (
              <div
                key={item.title}
                className="premium-surface p-6"
              >
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </FadeIn>
      </section>
    </div>
  );
}
