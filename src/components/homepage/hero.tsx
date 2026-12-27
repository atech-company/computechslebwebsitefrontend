"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type {
  HeroCampaignSettings,
  HeroLayout,
  HeroSlide,
} from "@/lib/homepage/hero-slides";

const themes: Record<
  HeroLayout,
  {
    section: string;
    kicker: string;
    title: string;
    body: string;
    cta: string;
    secondary: string;
    stage: string;
    image: string;
  }
> = {
  stage: {
    section: "bg-[#101114] text-white",
    kicker: "text-[#d6d3d1]",
    title: "text-white",
    body: "text-[#d6d3d1]",
    cta: "bg-white text-[#101114] hover:bg-[#f5f5f4]",
    secondary: "border-white/25 text-white hover:bg-white/10",
    stage: "bg-transparent",
    image: "object-contain p-6 sm:p-10",
  },
  studio: {
    section: "bg-[#f5f5f7] text-[#1d1d1f]",
    kicker: "text-[#6e6e73]",
    title: "text-[#1d1d1f]",
    body: "text-[#424245]",
    cta: "bg-[#1d1d1f] text-white hover:bg-black",
    secondary: "border-[#1d1d1f]/20 text-[#1d1d1f] hover:bg-black/5",
    stage: "bg-transparent",
    image: "object-contain p-4 sm:p-8",
  },
  folio: {
    section: "bg-[#f3efe6] text-[#1c1917]",
    kicker: "text-[#78716c]",
    title: "text-[#1c1917]",
    body: "text-[#44403c]",
    cta: "bg-[#1c1917] text-[#faf7f2] hover:bg-black",
    secondary: "border-[#1c1917]/20 text-[#1c1917] hover:bg-black/5",
    stage: "bg-transparent",
    image: "object-contain p-6 sm:p-10",
  },
  plate: {
    section: "bg-[#12171c] text-white",
    kicker: "text-[#a8b3bd]",
    title: "text-white",
    body: "text-[#d5dde4]",
    cta: "bg-[#e8eef3] text-[#12171c] hover:bg-white",
    secondary: "border-white/25 text-white hover:bg-white/10",
    stage: "bg-transparent",
    image: "object-contain p-4 sm:p-8",
  },
  offer: {
    section: "bg-[#fffdf8] text-[#171717]",
    kicker: "text-[#9a3412]",
    title: "text-[#171717]",
    body: "text-[#404040]",
    cta: "bg-[#9a3412] text-white hover:bg-[#7c2d12]",
    secondary: "border-[#171717]/15 text-[#171717] hover:bg-black/5",
    stage: "bg-transparent",
    image: "object-contain p-6",
  },
};

const lightStages = new Set<HeroLayout>(["studio", "folio", "offer"]);

function usesCssKnockout(src: string, layout: HeroLayout) {
  if (lightStages.has(layout)) return true;
  return /^(https?:)?\/\//i.test(src) || src.includes("/hero/uploads/");
}

function CampaignPhoto({
  slide,
  priority,
  active,
  reduce,
}: {
  slide: HeroSlide;
  priority: boolean;
  active: boolean;
  reduce: boolean;
}) {
  const drift =
    active && !reduce && slide.animation === "drift" ? "campaign-drift" : "";
  const common = {
    alt: slide.imageAlt,
    quality: 75,
    fetchPriority: priority ? ("high" as const) : ("auto" as const),
    loading: priority ? ("eager" as const) : ("lazy" as const),
  };
  const {
    props: { srcSet: mobileSrcSet, ...mobileProps },
  } = getImageProps({
    ...common,
    src: slide.mobileImage,
    width: 900,
    height: 675,
    sizes: "100vw",
  });
  const {
    props: { src: desktopSrc, srcSet: desktopSrcSet },
  } = getImageProps({
    ...common,
    alt: "",
    src: slide.desktopImage,
    width: 1600,
    height: 900,
    sizes: "58vw",
  });

  return (
    <>
      {priority ? (
        <>
          <link
            rel="preload"
            as="image"
            href={mobileProps.src}
            imageSrcSet={mobileSrcSet}
            imageSizes="100vw"
            media="(max-width: 767px)"
            fetchPriority="high"
          />
          <link
            rel="preload"
            as="image"
            href={desktopSrc}
            imageSrcSet={desktopSrcSet}
            imageSizes="58vw"
            media="(min-width: 768px)"
            fetchPriority="high"
          />
        </>
      ) : null}
      <picture>
        {slide.mobileAvif ? (
          <source media="(max-width: 767px)" type="image/avif" srcSet={slide.mobileAvif} />
        ) : null}
        <source
          media="(min-width: 768px)"
          srcSet={desktopSrcSet || desktopSrc}
          sizes="58vw"
        />
        <img
          {...mobileProps}
          alt={slide.imageAlt}
          srcSet={mobileSrcSet}
          className={cn(
            "campaign-photo absolute inset-0 h-full w-full",
            themes[slide.layout].image,
            drift,
            usesCssKnockout(slide.mobileImage, slide.layout) &&
              "campaign-knockout",
          )}
          style={
            {
              "--campaign-mobile-position": slide.mobilePosition,
              "--campaign-desktop-position": slide.desktopPosition,
            } as React.CSSProperties
          }
        />
      </picture>
    </>
  );
}

function HeroGuideCard({
  slide,
  active,
  isArabic,
}: {
  slide: HeroSlide;
  active: boolean;
  isArabic: boolean;
}) {
  if (!slide.highlights.length) return null;

  return (
    <div
      className={cn(
        "hero-guide-card",
        `hero-guide-card--${slide.layout}`,
        active && "is-active",
      )}
      aria-label={
        isArabic ? `دليل سريع: ${slide.title}` : `Quick guide: ${slide.title}`
      }
    >
      <div className="hero-guide-card__heading">
        <span aria-hidden="true">i</span>
        <strong>{isArabic ? "دليل سريع" : "QUICK GUIDE"}</strong>
      </div>
      <div className="hero-guide-card__body">
        {slide.highlights.map((highlight, highlightIndex) => (
          <div
            key={highlight}
            className="hero-guide-card__row"
            style={{ "--guide-index": highlightIndex } as React.CSSProperties}
          >
            <Check aria-hidden="true" />
            <strong>{highlight}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomeHero({
  slides,
  settings,
  browseLabel = "Browse catalog",
}: {
  slides: HeroSlide[];
  settings?: HeroCampaignSettings;
  browseLabel?: string;
}) {
  const locale = useLocale();
  const isArabic = locale === "ar";
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)", true);
  const autoplayMs = settings?.autoplayMs ?? 7000;
  const pauseOnHover = settings?.pauseOnHover !== false;
  const [emblaRef, emblaApi] = useEmblaCarousel({
    direction: isArabic ? "rtl" : "ltr",
    loop: slides.length > 1,
    duration: reduce ? 0 : settings?.animation === "fade" ? 36 : 44,
    watchDrag: slides.length > 1,
  });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    const frame = window.requestAnimationFrame(onSelect);
    return () => {
      window.cancelAnimationFrame(frame);
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (
      !emblaApi ||
      reduce ||
      paused ||
      !visible ||
      !pageVisible ||
      slides.length < 2
    )
      return;
    const id = window.setInterval(() => emblaApi.scrollNext(), autoplayMs);
    return () => window.clearInterval(id);
  }, [
    emblaApi,
    reduce,
    paused,
    visible,
    pageVisible,
    slides.length,
    selected,
    autoplayMs,
  ]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.05 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  if (!slides.length) return null;

  return (
    <section
      ref={sectionRef}
      className={cn(
        "christmas-hero relative bg-[#101114] text-white",
        (paused || !visible || !pageVisible) && "is-paused",
      )}
      aria-roledescription="carousel"
      aria-label={isArabic ? "العروض المميزة" : "Featured campaigns"}
      tabIndex={0}
      onMouseEnter={() => pauseOnHover && setPaused(true)}
      onMouseLeave={() => pauseOnHover && setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          if (isArabic) emblaApi?.scrollNext(reduce); else emblaApi?.scrollPrev(reduce);
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          if (isArabic) emblaApi?.scrollPrev(reduce); else emblaApi?.scrollNext(reduce);
        }
      }}
    >
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {slides.map((slide, index) => {
            const theme = themes[slide.layout];
            const active = selected === index;
            const Heading = index === 0 ? "h1" : "h2";
            const imageFirst = slide.layout === "folio";
            return (
              <div
                key={slide.id}
                className={cn(
                  "campaign-slide min-w-0 flex-[0_0_100%]",
                  active && "is-active",
                )}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} ${isArabic ? "من" : "of"} ${slides.length}: ${slide.title}`}
                aria-hidden={!active}
              >
                <div
                  className={cn(
                    "campaign-slide-surface site-container grid pb-16 md:min-h-[34rem] md:grid-cols-12 md:items-center md:pb-14",
                    theme.section,
                  )}
                >
                  <div
                    className={cn(
                      "campaign-stage relative order-2 mx-auto aspect-[4/3] w-full max-w-xl md:aspect-auto md:h-full md:max-w-none",
                      theme.stage,
                      imageFirst
                        ? "md:order-1 md:col-span-6"
                        : "md:col-span-7 md:col-start-6",
                      slide.layout === "offer" &&
                        "aspect-square w-[70%] md:col-span-5 md:col-start-8 md:w-full",
                    )}
                  >
                    <CampaignPhoto
                      slide={slide}
                      priority={false}
                      active={active}
                      reduce={Boolean(reduce)}
                    />
                    <HeroGuideCard
                      slide={slide}
                      active={active}
                      isArabic={isArabic}
                    />
                  </div>

                  <div
                    className={cn(
                      "campaign-copy order-1 flex flex-col justify-center px-5 pb-6 pt-8 sm:px-8 md:col-span-5 md:px-10 md:py-16",
                      imageFirst
                        ? "md:order-2 md:col-span-6 md:col-start-7"
                        : "md:col-start-1 md:row-start-1",
                      slide.layout === "offer" && "md:col-span-7",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[0.72rem] font-semibold uppercase tracking-[0.22em]",
                        theme.kicker,
                      )}
                    >
                      {slide.eyebrow}
                    </p>
                    <Heading
                      className={cn(
                        "mt-4 max-w-[14ch] text-balance text-[2.15rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-5xl lg:text-[3.35rem]",
                        theme.title,
                      )}
                    >
                      {slide.title}
                    </Heading>
                    {slide.subtitle ? (
                      <p
                        className={cn(
                          "mt-4 max-w-md text-base leading-7 sm:text-[1.05rem]",
                          theme.body,
                        )}
                      >
                        {slide.subtitle}
                      </p>
                    ) : null}
                    <div className="mt-7 flex flex-wrap gap-3">
                      <Link
                        href={slide.href}
                        tabIndex={active ? 0 : -1}
                        className={cn(
                          "inline-flex h-12 items-center rounded-full px-5 text-sm font-semibold transition",
                          theme.cta,
                        )}
                      >
                        {slide.cta}
                      </Link>
                      <Link
                        href="/shop"
                        tabIndex={active ? 0 : -1}
                        className={cn(
                          "inline-flex h-12 items-center rounded-full border px-5 text-sm font-semibold transition",
                          theme.secondary,
                        )}
                      >
                        {browseLabel}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20">
          <div className="site-container pointer-events-auto flex justify-center">
            <div className="flex items-center gap-3 rounded-full border border-white/15 bg-[#101114] p-1.5 ps-3 text-white">
              <div className="flex items-center gap-2">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`${isArabic ? "انتقل إلى الشريحة" : "Go to slide"} ${index + 1}: ${slide.title}`}
                    aria-current={index === selected ? "true" : undefined}
                    className={cn(
                      "hero-carousel-dot",
                      index === selected && "is-active",
                    )}
                    style={
                      {
                        "--hero-autoplay-ms": `${autoplayMs}ms`,
                      } as React.CSSProperties
                    }
                    onClick={() => emblaApi?.scrollTo(index, reduce)}
                  />
                ))}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"
                  aria-label={isArabic ? "الشريحة السابقة" : "Previous slide"}
                  onClick={() => emblaApi?.scrollPrev(reduce)}
                >
                  <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"
                  aria-label={isArabic ? "الشريحة التالية" : "Next slide"}
                  onClick={() => emblaApi?.scrollNext(reduce)}
                >
                  <ChevronRight className="h-5 w-5 rtl:rotate-180" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
