import Image from "next/image";
import { BadgeCheck, Banknote, Headphones, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { HeroSlide } from "@/lib/homepage/hero-slides";

const tileLabels = {
  en: ["Laptops", "Gaming laptops", "2-in-1 laptops", "MacBooks", "AI-ready laptops", "Accessories", "3D printing", "Deals"],
  ar: ["أجهزة اللابتوب", "لابتوب للألعاب", "أجهزة 2 في 1", "ماك بوك", "لابتوب للذكاء الاصطناعي", "الإكسسوارات", "الطباعة ثلاثية الأبعاد", "العروض"],
} as const;

const trustItems = {
  en: [
    { title: "Cash on delivery", body: "Pay when your order arrives.", icon: Banknote },
    { title: "Fast local delivery", body: "Reliable delivery across Lebanon.", icon: Truck },
    { title: "Genuine products", body: "Clear condition and trusted stock.", icon: BadgeCheck },
    { title: "Expert support", body: "Real help before and after you buy.", icon: Headphones },
  ],
  ar: [
    { title: "الدفع عند الاستلام", body: "ادفع عند وصول طلبك.", icon: Banknote },
    { title: "توصيل محلي سريع", body: "توصيل موثوق في جميع أنحاء لبنان.", icon: Truck },
    { title: "منتجات أصلية", body: "حالة واضحة ومخزون موثوق.", icon: BadgeCheck },
    { title: "دعم من الخبراء", body: "مساعدة حقيقية قبل الشراء وبعده.", icon: Headphones },
  ],
} as const;

const tileLayout = [
  "col-span-2 min-h-[16rem] sm:min-h-[19rem] md:min-h-[21rem] lg:col-span-8 lg:row-span-2 lg:min-h-[28rem]",
  "col-span-2 min-h-[16rem] sm:col-span-1 sm:min-h-[17rem] md:min-h-[19rem] lg:col-span-4 lg:row-span-2 lg:min-h-[28rem]",
  "min-h-[11.5rem] sm:min-h-[14rem] lg:col-span-3 lg:min-h-0",
  "min-h-[11.5rem] sm:min-h-[14rem] lg:col-span-3 lg:min-h-0",
  "min-h-[11.5rem] sm:min-h-[14rem] lg:col-span-3 lg:min-h-0",
  "min-h-[11.5rem] sm:min-h-[14rem] lg:col-span-3 lg:min-h-0",
  "min-h-[11.5rem] sm:min-h-[14rem] lg:col-span-3 lg:min-h-0",
  "min-h-[11.5rem] sm:min-h-[14rem] lg:col-span-3 lg:min-h-0",
] as const;

export function CategoryShowcase({ slides, locale }: { slides: HeroSlide[]; locale: string }) {
  const language = locale === "ar" ? "ar" : "en";
  const labels = tileLabels[language];
  const items = slides.slice(0, 8);

  if (!items.length) return null;

  return (
    <>
      <section className="bg-surface-subtle py-3 sm:py-4" aria-label={language === "ar" ? "فئات المتجر" : "Shop categories"}>
        <div className="site-container">
          {items.slice(2, 4).map((slide) => slide.mobileAvif ? (
            <link key={slide.id} rel="preload" as="image" type="image/avif" href={slide.mobileAvif} media="(max-width: 639px)" fetchPriority="low" />
          ) : null)}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-12 lg:auto-rows-[13.5rem]">
            {items.map((slide, index) => (
              <Link
                key={slide.id}
                href={slide.href}
                className={`store-category-tile storefront-edge group relative isolate overflow-hidden border border-border bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-accent/50 ${tileLayout[index] ?? "min-h-[11.5rem] lg:col-span-3"}`}
                style={{ "--category-index": index } as React.CSSProperties}
              >
                <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-4 sm:p-5">
                  <div>
                    <h2 className="max-w-[14ch] text-xl font-bold tracking-[-0.035em] text-foreground sm:text-2xl">
                      {labels[index] || slide.eyebrow}
                    </h2>
                    {index < 2 ? <p className="mt-1 line-clamp-3 max-w-[24ch] text-sm leading-5 text-muted">{slide.subtitle}</p> : null}
                  </div>
                  <span className="store-category-cta rounded-full border border-border bg-card/90 px-3 py-1 text-xs font-semibold text-foreground">
                    {language === "ar" ? "تسوق" : "Shop"}
                  </span>
                </div>

                <div className={`absolute inset-x-0 bottom-0 ${index < 2 ? "top-[7.25rem] sm:top-[8rem]" : "top-[4rem] sm:top-[4.5rem]"}`}>
                  <picture>
                    {slide.mobileAvif ? <source media="(max-width: 639px)" type="image/avif" srcSet={slide.mobileAvif} /> : null}
                    <source media="(max-width: 639px)" srcSet={slide.mobileImage} />
                    <Image
                      src={slide.desktopImage}
                      alt={slide.imageAlt}
                      fill
                      sizes={index < 2 ? "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 66vw" : "(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 25vw"}
                      className="object-contain object-bottom p-2.5 transition-transform duration-[var(--store-motion-reveal)] ease-[var(--store-motion-ease)] motion-safe:group-hover:scale-[1.025] sm:p-4"
                      loading={index < 2 ? "eager" : "lazy"}
                      fetchPriority={index < 2 ? "high" : "low"}
                    />
                  </picture>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-card" aria-label={language === "ar" ? "مزايا التسوق" : "Why shop with Computechs"}>
        <div className="grid w-full gap-px bg-border sm:grid-cols-2 xl:grid-cols-4">
          {trustItems[language].map((item) => (
            <div key={item.title} className="flex min-h-28 items-center gap-4 bg-card px-5 py-5 sm:px-6">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#050a35] text-cyan">
                <item.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-foreground">{item.title}</h2>
                <p className="mt-1 text-sm leading-5 text-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
