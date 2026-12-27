import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, ClipboardList, MessageCircle, RefreshCw, ShieldCheck, Timer } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getContact } from "@/lib/admin/customer-feedback";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: locale === "ar" ? "الاسترداد والاستبدال" : "Refunds and Exchanges",
    description: locale === "ar" ? "اعرف كيف تتواصل مع كمبيوتركس بشأن مشكلة في الحاسوب المحمول خلال يومين." : "How to contact Computechs about a laptop problem within two days and request an exchange or refund review.",
    alternates: localizedAlternates(locale, "/returns"),
  };
}

export default async function ReturnsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const contact = await getContact();
  const ar = locale === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const whatsapp = contact.whatsapp.replace(/\D/g, "");
  const steps = [
    { icon: Timer, title: t("Contact us within 2 days", "تواصل معنا خلال يومين"), body: t("If your laptop has a problem, contact us within two days of receiving it.", "إذا واجهت مشكلة في الحاسوب المحمول، تواصل معنا خلال يومين من استلامه.") },
    { icon: ClipboardList, title: t("Share the details", "أرسل التفاصيل"), body: t("Send your order number and a clear description of the problem. Photos can help us review it.", "أرسل رقم الطلب ووصفاً واضحاً للمشكلة. ويمكن أن تساعدنا الصور في مراجعتها.") },
    { icon: RefreshCw, title: t("We review the next step", "نراجع الخطوة التالية"), body: t("Our team reviews the problem with you. In most cases, we arrange an exchange for another laptop. A refund is considered when appropriate after review.", "يراجع فريقنا المشكلة معك. في معظم الحالات نرتب استبدال الحاسوب المحمول بآخر، ويُنظر في الاسترداد عند الاقتضاء بعد المراجعة.") },
  ];

  return (
    <main className="site-container pb-16 pt-6 sm:pt-10">
      <nav className="mb-5 flex items-center gap-2 text-sm text-muted" aria-label={t("Breadcrumb", "مسار التنقل")}><Link href="/" className="hover:text-accent">{t("Home", "الرئيسية")}</Link><span aria-hidden="true">/</span><span className="text-foreground">{t("Refunds and exchanges", "الاسترداد والاستبدال")}</span></nav>
      <header className="relative overflow-hidden rounded-[1.75rem] bg-[#071938] px-6 py-12 text-white sm:px-10 sm:py-16 lg:px-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(27,116,227,0.38),transparent_46%)]" />
        <div className="relative max-w-3xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-cyan-100"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{t("PURCHASE SUPPORT", "دعم ما بعد الشراء")}</span><h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{t("Refunds and exchanges", "الاسترداد والاستبدال")}</h1><p className="mt-4 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">{t("If a laptop has a problem, tell us promptly. We will review it with you and explain the available next step.", "إذا واجهت مشكلة في الحاسوب المحمول، أخبرنا سريعاً. سنراجع المشكلة معك ونوضح الخطوة التالية المتاحة.")}</p></div>
      </header>

      <section aria-labelledby="returns-summary" className="mt-10"><h2 id="returns-summary" className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("What to know", "ما يجب معرفته")}</h2><div className="mt-5 grid gap-4 md:grid-cols-3">
        {[{ value: t("2 days", "يومان"), label: t("Contact window after delivery", "مهلة التواصل بعد الاستلام") }, { value: t("Laptop problems", "مشكلات الحاسوب المحمول"), label: t("Requests covered by this process", "الطلبات التي تشملها هذه الإجراءات") }, { value: t("Exchange first", "الاستبدال غالباً"), label: t("The usual outcome after review", "الحل المعتاد بعد المراجعة") }].map((item) => <div key={item.value} className="rounded-2xl border border-border bg-card p-6"><p className="text-xl font-semibold text-accent">{item.value}</p><p className="mt-2 text-sm leading-6 text-muted">{item.label}</p></div>)}
      </div></section>

      <section aria-labelledby="returns-process" className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{t("Simple process", "خطوات واضحة")}</p><h2 id="returns-process" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t("How to request help", "كيف تطلب المساعدة")}</h2><p className="mt-3 text-sm leading-6 text-muted">{t("Please contact our team before sending or returning an item. We will explain what information we need and how to proceed.", "يرجى التواصل مع فريقنا قبل إرسال المنتج أو إرجاعه. سنوضح المعلومات المطلوبة وكيفية المتابعة.")}</p></div><ol className="space-y-3">{steps.map(({ icon: Icon, title, body }, index) => <li key={title} className="flex gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-cyan-300"><Icon className="h-5 w-5" aria-hidden="true" /></span><div><span className="text-xs font-semibold text-accent">{t("STEP", "الخطوة")} {index + 1}</span><h3 className="mt-1 text-lg font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted">{body}</p></div></li>)}</ol></section>

      <section className="mt-14 rounded-2xl border border-border bg-surface-subtle p-6 sm:p-8"><h2 className="text-2xl font-semibold tracking-tight">{t("A few important details", "تفاصيل مهمة")}</h2><div className="mt-4 grid gap-4 text-sm leading-6 text-muted sm:grid-cols-2"><p>{t("This process applies when a laptop has a problem. A change of mind alone is not a reason for a return under this policy.", "تنطبق هذه الإجراءات عندما يواجه الحاسوب المحمول مشكلة. تغيير الرأي وحده ليس سبباً للإرجاع بموجب هذه السياسة.")}</p><p>{t("An exchange is the usual resolution. Refunds are not automatic and depend on our review of the reported problem.", "الاستبدال هو الحل المعتاد. الاسترداد ليس تلقائياً ويعتمد على مراجعتنا للمشكلة المبلّغ عنها.")}</p></div></section>

      <section className="mt-14 rounded-[1.75rem] bg-[#0b2148] p-6 text-white sm:p-10"><div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="text-sm font-semibold text-cyan-200">{t("Need help with a laptop?", "هل تحتاج إلى مساعدة بشأن حاسوب محمول؟")}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">{t("Tell us what happened", "أخبرنا بما حدث")}</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{t("Include your order number and a description of the problem when you contact us.", "أرفق رقم طلبك ووصف المشكلة عند التواصل معنا.")}</p></div><div className="flex flex-wrap gap-3">{whatsapp ? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"><MessageCircle className="h-4 w-4" aria-hidden="true" />WhatsApp</a> : null}<Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 px-5 text-sm font-semibold hover:bg-white/10">{t("Contact us", "تواصل معنا")}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></Link></div></div></section>
    </main>
  );
}
