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
  "col-span-2 min-h-[19rem] sm:min-h-[23rem] lg:col-span-8 lg:row-span-2 lg:min-h-[32rem]",
  "col-span-2 min-h-[18rem] sm:col-span-1 lg:col-span-4 lg:row-span-2 lg:min-h-[32rem]",
  "min-h-[14rem] sm:min-h-[18rem] lg:col-span-3",
  "min-h-[14rem] sm:min-h-[18rem] lg:col-span-3",
  "min-h-[14rem] sm:min-h-[18rem] lg:col-span-3",
  "min-h-[14rem] sm:min-h-[18rem] lg:col-span-3",
  "min-h-[14rem] sm:min-h-[18rem] lg:col-span-3",
  "min-h-[14rem] sm:min-h-[18rem] lg:col-span-3",
] as const;

export function CategoryShowcase({ slides, locale }: { slides: HeroSlide[]; locale: string }) {
  const language = locale === "ar" ? "ar" : "en";
  const labels = tileLabels[language];
  const items = slides.slice(0, 8);

  if (!items.length) return null;

  return (
    <>
      <section className="bg-[#f5f6f8] py-4 sm:py-6" aria-label={language === "ar" ? "فئات المتجر" : "Shop categories"}>
        <div className="site-container">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-12 lg:auto-rows-[15.5rem] lg:gap-4">
            {items.map((slide, index) => (
              <Link
                key={slide.id}
                href={slide.href}
                className={`group relative isolate overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 ${tileLayout[index] ?? "min-h-[14rem] lg:col-span-3"}`}
              >
                <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-5 sm:p-6">
                  <div>
                    <h2 className="max-w-[14ch] text-xl font-bold tracking-[-0.035em] text-slate-950 sm:text-2xl">
                      {labels[index] || slide.eyebrow}
                    </h2>
                    {index < 2 ? <p className="mt-1 max-w-[24ch] text-sm leading-5 text-slate-500">{slide.subtitle}</p> : null}
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700">
                    {language === "ar" ? "تسوق" : "Shop"}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 top-[4.8rem] sm:top-[5.2rem]">
                  <Image
                    src={slide.desktopImage}
                    alt={slide.imageAlt}
                    fill
                    sizes={index === 0 ? "(max-width: 1023px) 100vw, 66vw" : "(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 25vw"}
                    className="object-contain object-bottom p-3 transition-transform duration-300 group-hover:scale-[1.025] sm:p-5"
                    priority={index < 2}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white" aria-label={language === "ar" ? "مزايا التسوق" : "Why shop with Computechs"}>
        <div className="site-container grid gap-px bg-slate-200 sm:grid-cols-2 xl:grid-cols-4">
          {trustItems[language].map((item) => (
            <div key={item.title} className="flex min-h-28 items-center gap-4 bg-white px-5 py-5 sm:px-6">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#050a35] text-cyan">
                <item.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-950">{item.title}</h2>
                <p className="mt-1 text-sm leading-5 text-slate-500">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
