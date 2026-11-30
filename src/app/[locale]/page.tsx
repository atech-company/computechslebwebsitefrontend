import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HomeHero } from "@/components/homepage/hero";
import { SectionHeading } from "@/components/homepage/section-heading";
import { ProductGrid } from "@/components/products/product-grid";
import { FadeIn } from "@/components/animations/fade-in";
import { RecentlyViewedSection } from "@/components/homepage/recently-viewed";
import { CategoryIconSlider } from "@/components/homepage/category-icon-slider";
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
    getProducts({ perPage: 16, orderby: "popularity", order: "desc" }),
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
  const dealIds = new Set(deals.products.map((product) => product.id));
  const featuredProducts = featured.products
    .filter((product) => !dealIds.has(product.id))
    .slice(0, 10);

  return (
    <div>
      <HomeHero
        slides={hero.slides}
        settings={hero.settings}
        browseLabel={t("explore")}
      />

      <CategoryIconSlider categories={topCategories} locale={locale} />

      <section className="content-auto-section bg-surface-subtle py-16 lg:py-20">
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

      <section className="site-container content-auto-section py-16 lg:py-20">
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

      <section className="site-container content-auto-section py-16 lg:py-20">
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

      <section className="site-container content-auto-section py-16 lg:py-20">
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
