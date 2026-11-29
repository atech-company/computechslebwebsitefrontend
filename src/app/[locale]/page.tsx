import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HomeHero } from "@/components/homepage/hero";
import { SectionHeading } from "@/components/homepage/section-heading";
import { ProductGrid } from "@/components/products/product-grid";
import { FadeIn } from "@/components/animations/fade-in";
import { RecentlyViewedSection } from "@/components/homepage/recently-viewed";
import {
  getBrands,
  getCategories,
  getProducts,
} from "@/lib/woocommerce/products";
import { resolveHeroSlides } from "@/lib/homepage/hero-slides";
import homepage from "../../../content/homepage.json";

type Props = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  const [deals, featured, categories, brands] = await Promise.all([
    getProducts({ onSale: true, perPage: 8, orderby: "date", order: "desc" }),
    getProducts({ perPage: 8, orderby: "popularity", order: "desc" }),
    getCategories({ hideEmpty: true }),
    getBrands(),
  ]);

  const hero = resolveHeroSlides({
    deals: deals.products,
    featured: featured.products,
    ctaFallback: t("shopNow"),
    locale,
  });
  const topCategories = categories.filter((c) => c.parent === 0).slice(0, 8);

  return (
    <div>
      <HomeHero
        slides={hero.slides}
        settings={hero.settings}
        browseLabel={t("explore")}
      />

      <section className="content-auto-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <FadeIn>
          <SectionHeading
            title={t("shopByCategory")}
            href="/shop"
            actionLabel={t("viewAll")}
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="apple-card apple-card-interactive group overflow-hidden rounded-[26px]"
              >
                <div className="relative aspect-[4/3] bg-[#f5f5f7] dark:bg-[#2c2c2e]">
                  {cat.image?.src ? (
                    <Image
                      src={cat.image.src}
                      alt={cat.name}
                      fill
                      className="object-contain p-6 transition duration-500 group-hover:scale-105"
                      sizes="(max-width: 767px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted">
                      {cat.name}
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="font-medium">{cat.name}</p>
                  <p className="text-xs text-muted">{cat.count} products</p>
                </div>
              </Link>
            ))}
          </div>
        </FadeIn>
      </section>

      <section className="content-auto-section apple-section-tint py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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

      <section className="content-auto-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <FadeIn>
          <SectionHeading
            title={t("featured")}
            href="/shop"
            actionLabel={t("viewAll")}
          />
          <ProductGrid products={featured.products} locale={locale} />
        </FadeIn>
      </section>

      <section className="content-auto-section mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        {homepage.promoBanners.map((banner) => (
          <Link
            key={banner.title}
            href={banner.href}
            className={
              banner.tone === "dark"
                ? "apple-card-interactive rounded-[28px] bg-[#1d1d1f] p-8 text-white shadow-[0_10px_30px_rgba(0,0,0,0.16)]"
                : banner.tone === "cyan"
                  ? "apple-card-interactive rounded-[28px] bg-[#0071e3] p-8 text-white shadow-[0_10px_30px_rgba(0,113,227,0.2)]"
                  : "apple-card apple-card-interactive rounded-[28px] p-8"
            }
          >
            <h3 className="text-2xl font-semibold">{banner.title}</h3>
            <p className="mt-2 text-sm opacity-80">{banner.subtitle}</p>
          </Link>
        ))}
      </section>

      <section className="content-auto-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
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
                className="apple-card apple-card-interactive flex aspect-square items-center justify-center rounded-[24px] p-4"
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

      <section className="content-auto-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <FadeIn>
          <SectionHeading title={t("whyTitle")} />
          <p className="mb-8 max-w-2xl text-muted">{t("whySubtitle")}</p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {homepage.why.map((item) => (
              <div
                key={item.title}
                className="apple-card rounded-[24px] p-6"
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
