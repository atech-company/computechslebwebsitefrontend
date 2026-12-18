"use client";

import {
  Box,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Headphones,
  Keyboard,
  Laptop,
  Monitor,
  Network,
  PackageOpen,
  Tablet,
} from "lucide-react";
import { CategoryThumbnail } from "@/components/layout/category-thumbnail";
import { useRef } from "react";
import { Link } from "@/i18n/navigation";
import { formatCategoryDisplayName } from "@/lib/utils";
import type { StoreCategory } from "@/types/woocommerce";

const iconBySlug = {
  "3d-printer": Box,
  "3d-printers": Box,
  accessories: Keyboard,
  "graphic-card": Cpu,
  "graphics-card": Cpu,
  "graphics-cards": Cpu,
  headphones: Headphones,
  laptops: Laptop,
  macbooks: Laptop,
  network: Network,
  networking: Network,
  pc: PackageOpen,
  screens: Monitor,
  monitors: Monitor,
  tablets: Tablet,
} as const;

export function CategoryIconSlider({
  categories,
  locale,
}: {
  categories: StoreCategory[];
  locale: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const scroll = (direction: -1 | 1) => {
    trackRef.current?.scrollBy({
      left: direction * Math.min(trackRef.current.clientWidth * 0.72, 560),
      behavior: "smooth",
    });
  };

  return (
    <section className="category-rail border-b border-border bg-card" aria-label="Product categories">
      <div className="site-container relative py-5 sm:py-7">
        <button
          type="button"
          className="category-rail__arrow category-rail__arrow--start"
          aria-label="Previous categories"
          onClick={() => scroll(locale === "ar" ? 1 : -1)}
        >
          <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
        </button>
        <div ref={trackRef} className="category-rail__track native-scroll">
          {categories.map((category) => {
            const Icon =
              iconBySlug[category.slug.toLowerCase() as keyof typeof iconBySlug] ??
              PackageOpen;
            return (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="category-rail__item group"
              >
                <span className="category-rail__icon" aria-hidden="true">
                  <span className="sm:hidden"><CategoryThumbnail category={category} className="h-14 w-14"/></span><Icon className="hidden h-8 w-8 stroke-[1.65] sm:block sm:h-10 sm:w-10" />
                </span>
                <strong>{formatCategoryDisplayName(category, locale)}</strong>
                <small>{category.count}</small>
              </Link>
            );
          })}
        </div>
        <button
          type="button"
          className="category-rail__arrow category-rail__arrow--end"
          aria-label="Next categories"
          onClick={() => scroll(locale === "ar" ? -1 : 1)}
        >
          <ChevronRight className="h-5 w-5 rtl:rotate-180" />
        </button>
      </div>
    </section>
  );
}
