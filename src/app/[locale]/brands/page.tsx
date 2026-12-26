import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { FadeIn } from "@/components/animations/fade-in";
import { getBrands } from "@/lib/woocommerce/products";
import { connection } from "next/server";
import type { StoreBrand } from "@/types/woocommerce";
import { localizedAlternates } from "@/lib/seo";
export const revalidate = 600;
type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return {
    title: t("brands"),
    description:
      locale === "ar"
        ? "تصفح أشهر العلامات التجارية للأجهزة والإلكترونيات لدى كمبيوتركس."
        : "Explore the leading laptop, computer, and electronics brands at Computechs.",
    alternates: localizedAlternates(locale, "/brands"),
  };
}

export default async function BrandsPage({ params }: Props) {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale);
  const tNav = await getTranslations("nav");
  const tHome = await getTranslations("home");
  let brands: StoreBrand[] = [];
  let unavailable = false;
  try {
    brands = await getBrands(100, false);
  } catch {
    unavailable = true;
  }

  return (
    <div className="site-container py-10">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: tNav("brands") },
        ]}
      />

      <FadeIn>
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {tHome("shopByBrand")}
          </h1>
          <p className="mt-2 text-muted">
            {locale === "ar" ? "اختر علامتك المفضلة لتصفح منتجاتها" : "Choose your favorite brand to explore its laptops and electronics."}
          </p>
        </div>

        {unavailable ? (
          <div role="status" className="rounded-2xl border border-border p-10 text-center text-muted">
            <p>{locale === "ar" ? "العلامات التجارية غير متاحة مؤقتاً. يرجى المحاولة مجدداً." : "Brands are temporarily unavailable. Please try again shortly."}</p>
            <a href={`/${locale}/brands`} className="mt-4 inline-block text-accent underline">{locale === "ar" ? "إعادة المحاولة" : "Try again"}</a>
          </div>
        ) : brands.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.slug}`}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-white p-4">
                  {brand.image?.src ? (
                    <Image
                      src={brand.image.src}
                      alt={brand.name}
                      width={120}
                      height={120}
                      className="max-h-24 max-w-full w-auto object-contain transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-center text-sm font-semibold text-slate-900">
                      {brand.name}
                    </span>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium">{brand.name}</p>
                  <p className="text-xs text-muted">{brand.count} {locale === "ar" ? "منتج" : "products"}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">
            {locale === "ar" ? "لا توجد علامات تجارية" : "No brands found"}
          </p>
        )}
      </FadeIn>
    </div>
  );
}
