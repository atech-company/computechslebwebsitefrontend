import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Bot, Cpu, HardDrive, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { TechAssistant } from "@/components/ai/tech-assistant";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: locale === "ar" ? "مساعد كمبيوتركس التقني" : "Computechs Tech Assistant",
    description: locale === "ar"
      ? "اسأل عن اللابتوبات وأجهزة الكمبيوتر وقطعها وتقنيات كمبيوتركس لبنان."
      : "Ask about laptops, desktops, components, and technology at Computechs Lebanon.",
    alternates: localizedAlternates(locale, "/ai"),
    robots: { index: true, follow: true },
  };
}

export default async function AiPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";

  return (
    <main className="site-container pb-20 pt-6 sm:pt-10">
      <Breadcrumbs items={[{ label: ar ? "الرئيسية" : "Home", href: "/" }, { label: ar ? "المساعد التقني" : "Tech assistant" }]} />
      <section className="relative mt-5 overflow-hidden rounded-[1.75rem] border border-blue-500/25 bg-[#08152d] px-5 py-8 text-white sm:px-9 sm:py-11">
        <div className="pointer-events-none absolute -end-16 -top-28 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold text-cyan-100"><Bot className="h-4 w-4" />Computechs AI</span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{ar ? "مساعدك التقني من كمبيوتركس" : "Your Computechs tech assistant"}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">{ar
            ? "اسأل عن اختيار اللابتوب أو الكمبيوتر المكتبي، المواصفات، الترقية، التوافق، ومنتجات متجرنا."
            : "Get help choosing a laptop or desktop, understanding specifications, planning upgrades, and finding products in our store."}</p>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(260px,.7fr)]">
        <TechAssistant locale={ar ? "ar" : "en"} />
        <aside className="space-y-4" aria-label={ar ? "مواضيع المساعد" : "Assistant topics"}>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">{ar ? "كيف يمكنني المساعدة؟" : "What can I help with?"}</h2>
            <ul className="mt-4 space-y-4 text-sm text-muted">
              <li className="flex gap-3"><Cpu className="mt-0.5 h-5 w-5 shrink-0 text-accent" /><span>{ar ? "اختيار اللابتوب أو الكمبيوتر المناسب لعملك وميزانيتك" : "Choosing a laptop or desktop for your work and budget"}</span></li>
              <li className="flex gap-3"><HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-accent" /><span>{ar ? "فهم المعالج والذاكرة والتخزين وكرت الشاشة" : "Understanding processors, memory, storage, and graphics"}</span></li>
              <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" /><span>{ar ? "مقارنة الخيارات والتحقق من منتجات كمبيوتركس" : "Comparing options and exploring Computechs products"}</span></li>
            </ul>
          </div>
          <p className="rounded-2xl border border-border bg-surface-subtle p-4 text-xs leading-6 text-muted">{ar
            ? "المساعد مخصص للتقنية ومنتجات كمبيوتركس فقط. الأسعار والتوفر قد يتغيران؛ تحقق من صفحة المنتج قبل الشراء."
            : "This assistant focuses on technology and Computechs products. Prices and availability can change; check the product page before buying."}</p>
        </aside>
      </div>
    </main>
  );
}
