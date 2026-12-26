import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight, LayoutGrid } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCategories } from "@/lib/woocommerce/products";
import { formatCategoryDisplayName } from "@/lib/utils";
import { localizedAlternates } from "@/lib/seo";
import type { StoreCategory } from "@/types/woocommerce";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: locale === "ar" ? "الفئات" : "Categories",
    description: locale === "ar"
      ? "تصفح فئات أجهزة الكمبيوتر والإلكترونيات من كمبيوتركس لبنان."
      : "Browse laptop, computer, and electronics categories at Computechs Lebanon.",
    alternates: localizedAlternates(locale, "/categories"),
  };
}

export default async function CategoriesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  let categories: StoreCategory[] = [];
  let unavailable = false;
  try {
    categories = await getCategories({ hideEmpty: true });
    categories.sort((a, b) =>
      formatCategoryDisplayName(a, locale).localeCompare(formatCategoryDisplayName(b, locale), locale),
    );
  } catch {
    unavailable = true;
  }

  return (
    <div className="site-container py-6 sm:py-10">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight text-foreground">
        {ar ? "الفئات" : "Categories"}
      </h1>
      {unavailable ? (
        <div role="status" className="premium-surface space-y-4 p-6 text-center">
          <p className="text-muted">{ar ? "الفئات غير متاحة مؤقتاً. يرجى المحاولة مجدداً." : "Categories are temporarily unavailable. Please try again."}</p>
          <a href={`/${locale}/categories`} className="inline-block rounded-xl bg-accent px-4 py-3 font-medium text-white">
            {ar ? "إعادة المحاولة" : "Try again"}
          </a>
        </div>
      ) : categories.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {categories.map((category) => {
            const name = formatCategoryDisplayName(category, locale);
            return (
              <li key={category.id}>
                <Link href={`/category/${category.slug}`} className="premium-surface group flex h-full min-w-0 flex-col overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                  <div className="relative flex aspect-[4/3] items-center justify-center bg-surface-subtle">
                    {category.image?.src ? (
                      <Image src={category.image.src} alt={category.image.alt || name} fill sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw" className="object-contain p-4 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-105" />
                    ) : (
                      <LayoutGrid className="h-12 w-12 text-accent" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-2 p-3 sm:p-4">
                    <span className="break-words text-sm font-semibold text-foreground">{name}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-accent rtl:-rotate-90" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="premium-surface p-6 text-center">
          <p className="text-muted">{ar ? "لا توجد فئات متاحة حالياً." : "No categories are available yet."}</p>
          <Link href="/shop" className="mt-4 inline-block font-medium text-accent">{ar ? "تصفح المتجر" : "Browse the store"}</Link>
        </div>
      )}
    </div>
  );
}
