import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ArrowUpRight, Clock3, Headphones, Mail, MapPin, MessageCircle, PackageCheck, Phone, ShieldCheck, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { FeedbackForm } from "@/components/account/feedback-form";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getContact, listReviews } from "@/lib/admin/customer-feedback";
import { getSessionUser } from "@/lib/auth/session";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: locale === "ar" ? "تواصل معنا" : "Contact Us",
    description: locale === "ar" ? "تواصل مع فريق كمبيوتركس للمساعدة في المنتجات والطلبات والدعم." : "Contact Computechs for product advice, order help, and support.",
    alternates: localizedAlternates(locale, "/contact"),
  };
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [contact, reviews, user] = await Promise.all([getContact(), listReviews().catch(() => []), getSessionUser()]);
  const ar = locale === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const canSendMessage = adminDatabaseConfigured();
  const whatsapp = contact.whatsapp.replace(/\D/g, "");
  const phone = contact.phone.replace(/[^+0-9]/g, "");

  const channels = [
    ...(whatsapp ? [{ icon: MessageCircle, title: "WhatsApp", detail: t("Chat with our team", "تحدث مع فريقنا"), value: contact.whatsapp, href: `https://wa.me/${whatsapp}`, external: true }] : []),
    ...(contact.email ? [{ icon: Mail, title: t("Email", "البريد الإلكتروني"), detail: t("For detailed questions", "للأسئلة التفصيلية"), value: contact.email, href: `mailto:${contact.email}`, external: false }] : []),
    ...(phone ? [{ icon: Phone, title: t("Call us", "اتصل بنا"), detail: t("Speak with support", "تحدث مع الدعم"), value: contact.phone, href: `tel:${phone}`, external: false }] : []),
  ];
  const topics = [
    { icon: PackageCheck, title: t("Orders and delivery", "الطلبات والتوصيل"), detail: t("Include your order number so we can find it quickly.", "أرسل رقم طلبك لنتمكن من العثور عليه بسرعة.") },
    { icon: Headphones, title: t("Choosing a product", "اختيار المنتج"), detail: t("Tell us what you need and your budget.", "أخبرنا بما تحتاجه والميزانية المتاحة.") },
    { icon: ShieldCheck, title: t("Returns and warranty", "الإرجاع والضمان"), detail: t("Describe the problem and include your order details.", "اشرح المشكلة وأرفق تفاصيل طلبك.") },
  ];

  return (
    <main className="site-container pb-16 pt-6 sm:pt-10">
      <nav className="mb-5 flex items-center gap-2 text-sm text-muted" aria-label={t("Breadcrumb", "مسار التنقل")}>
        <Link href="/" className="hover:text-accent">{t("Home", "الرئيسية")}</Link><span aria-hidden="true">/</span><span className="text-foreground">{t("Contact", "تواصل معنا")}</span>
      </nav>

      <section className="relative overflow-hidden rounded-[1.75rem] bg-[#071938] px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(27,116,227,0.38),transparent_46%)]" />
        <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-cyan-100"><Headphones className="h-4 w-4" aria-hidden="true" />{t("COMPUTECHS SUPPORT", "دعم كمبيوتركس")}</p>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{ar ? contact.headingAr || contact.heading : contact.heading}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">{ar ? contact.descriptionAr || contact.description : contact.description}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {whatsapp ? <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 font-semibold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><MessageCircle className="h-5 w-5" aria-hidden="true" />{t("Chat on WhatsApp", "تواصل عبر واتساب")}</a> : null}
              {canSendMessage ? <a href="#send-message" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-5 font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{t("Send a message", "أرسل رسالة")}</a> : null}
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm sm:p-6">
            <p className="text-sm font-semibold text-cyan-200">{t("We can help with", "يمكننا مساعدتك في")}</p>
            <ul className="mt-4 space-y-4">{topics.map(({ icon: Icon, title, detail }) => <li key={title} className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10"><Icon className="h-5 w-5 text-cyan-200" aria-hidden="true" /></span><span><strong className="block text-sm font-semibold">{title}</strong><span className="mt-0.5 block text-xs leading-5 text-slate-300">{detail}</span></span></li>)}</ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-channels" className="mt-12">
        <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{t("Choose a channel", "اختر طريقة التواصل")}</p><h2 id="contact-channels" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t("Reach us your way", "تواصل بالطريقة التي تناسبك")}</h2></div>
        <div className="grid gap-3 md:grid-cols-3">{channels.map(({ icon: Icon, title, detail, value, href, external }) => <a key={title} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex min-w-0 items-start gap-4 rounded-2xl border border-border bg-card p-5 transition duration-300 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-accent"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-cyan-300"><Icon className="h-5 w-5" aria-hidden="true" /></span><span className="min-w-0 flex-1"><strong className="block text-sm font-semibold">{title}</strong><span className="mt-0.5 block text-xs text-muted">{detail}</span><span className="mt-3 block break-all text-sm font-medium text-accent">{value}</span></span><ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition group-hover:text-accent" aria-hidden="true" /></a>)}</div>
        {(contact.address || contact.hours) ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{contact.address ? <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" /><div><h3 className="text-sm font-semibold">{t("Visit us", "زورونا")}</h3><p className="mt-1 whitespace-pre-line text-sm text-muted">{contact.address}</p></div></div> : null}{contact.hours ? <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4"><Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" /><div><h3 className="text-sm font-semibold">{t("Opening hours", "ساعات العمل")}</h3><p className="mt-1 whitespace-pre-line text-sm text-muted">{contact.hours}</p></div></div> : null}</div> : null}
      </section>

      {canSendMessage ? <section id="send-message" className="mt-14 grid scroll-mt-28 gap-8 rounded-[1.75rem] border border-border bg-surface-subtle p-5 sm:p-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:p-10"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{t("Write to us", "اكتب لنا")}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t("Send us a message", "أرسل لنا رسالة")}</h2><p className="mt-3 max-w-md text-sm leading-6 text-muted">{t("Tell us what you need. For an existing order, add the order number and the best way to reach you.", "أخبرنا بما تحتاجه. إذا كان استفسارك عن طلب سابق، أضف رقم الطلب وطريقة التواصل المناسبة.")}</p></div><FeedbackForm mode="contact" locale={locale} /></section> : null}

      <section className="mt-14 grid gap-7 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8"><h2 className="text-2xl font-semibold tracking-tight">{t("Quick answers", "إجابات سريعة")}</h2><div className="mt-4 divide-y divide-border">{[
          [t("How do I check availability?", "كيف أتحقق من توفر المنتج؟"), t("Check the product page or ask us to confirm before ordering.", "تحقق من صفحة المنتج أو تواصل معنا لتأكيد التوفر قبل الطلب.")],
          [t("How can I get help with an order?", "كيف أحصل على مساعدة بشأن طلبي؟"), t("Send your order number and a short description of your question.", "أرسل رقم الطلب ووصفاً مختصراً لاستفسارك.")],
          [t("What if my laptop has a problem?", "ماذا لو واجهت مشكلة في الحاسوب المحمول؟"), t("Contact us within two days of delivery with your order details and a description of the problem.", "تواصل معنا خلال يومين من الاستلام مع تفاصيل طلبك ووصف المشكلة.")],
        ].map(([question, answer]) => <details key={question} className="py-4"><summary className="cursor-pointer text-sm font-semibold marker:text-accent">{question}</summary><p className="mt-2 text-sm leading-6 text-muted">{answer}</p></details>)}</div><Link href="/returns" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">{t("Read returns information", "اقرأ معلومات الإرجاع")}<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link></div>
        <div className="rounded-2xl bg-[#0b2148] p-6 text-white sm:p-8"><p className="text-sm font-semibold text-cyan-200">{t("Support and trust", "الدعم والثقة")}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">{t("Information before you reach out", "معلومات قبل التواصل")}</h2><p className="mt-3 text-sm leading-6 text-slate-300">{t("Review our returns information or ask our team about a specific order. We will help you find the right next step.", "راجع معلومات الإرجاع أو اسأل فريقنا عن طلبك لنساعدك في الخطوة التالية.")}</p><div className="mt-6 flex flex-wrap gap-3"><Link href="/returns" className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 text-sm font-semibold text-[#0b2148] hover:bg-cyan-50">{t("Returns and exchanges", "الإرجاع والاستبدال")}</Link><Link href="/privacy" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-4 text-sm font-semibold hover:bg-white/10">{t("Privacy", "الخصوصية")}</Link></div></div>
      </section>

      <section id="reviews" className="mt-14 border-t border-border pt-12"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{t("Customer stories", "آراء العملاء")}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{t("Your experience matters", "رأيك يهمنا")}</h2>{reviews.length ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{reviews.map((review, index) => <article key={`${review.display_name}-${index}`} className="rounded-2xl border border-border bg-card p-5"><div className="flex gap-1" aria-label={`${review.rating} / 5`}>{Array.from({ length: 5 }, (_, star) => <Star key={star} className={`h-4 w-4 ${star < review.rating ? "fill-amber-400 text-amber-400" : "text-muted"}`} aria-hidden="true" />)}</div><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">{review.message}</p><p className="mt-4 text-sm font-semibold">{review.display_name}</p></article>)}</div> : <p className="mt-5 text-sm text-muted">{t("No published reviews yet.", "لا توجد تقييمات منشورة بعد.")}</p>}{canSendMessage ? (user ? <div className="mt-7 max-w-xl"><FeedbackForm mode="review" locale={locale} /></div> : <Link href="/account/login" className="mt-7 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-500">{t("Sign in to write a review", "سجّل الدخول لإضافة تقييم")}</Link>) : null}</section>
    </main>
  );
}
