import { ArrowRight, FileText, Mail } from "lucide-react";
import { unstable_cache } from "next/cache";
import { Link } from "@/i18n/navigation";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getContact } from "@/lib/admin/customer-feedback";
import { getPublishedAdminPage } from "@/lib/admin/pages";

export type PolicyKind = "privacy" | "terms";

const policySlug: Record<PolicyKind, string> = {
  privacy: "privacy-policy",
  terms: "terms-of-use",
};

const getCachedPolicy = unstable_cache(
  (slug: string, locale: "en" | "ar") => getPublishedAdminPage(slug, locale),
  ["published-legal-pages"],
  { revalidate: 60 },
);

export async function getPolicy(kind: PolicyKind, locale: string) {
  if (!adminDatabaseConfigured()) return null;
  return getCachedPolicy(policySlug[kind], locale === "ar" ? "ar" : "en").catch(() => null);
}

export async function PolicyPage({ kind, locale }: { kind: PolicyKind; locale: string }) {
  const ar = locale === "ar";
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const [policy, contact] = await Promise.all([getPolicy(kind, locale), getContact()]);
  const title = kind === "privacy" ? t("Privacy Policy", "سياسة الخصوصية") : t("Terms of Use", "شروط الاستخدام");
  const other = kind === "privacy" ? { href: "/terms" as const, label: t("Terms of Use", "شروط الاستخدام") } : { href: "/privacy" as const, label: t("Privacy Policy", "سياسة الخصوصية") };
  const sections = policy?.blocks.filter((block) => block.title || block.body) || [];

  return (
    <main className="site-container pb-16 pt-6 sm:pt-10">
      <nav className="mb-5 flex items-center gap-2 text-sm text-muted" aria-label={t("Breadcrumb", "مسار التنقل")}><Link href="/" className="hover:text-accent">{t("Home", "الرئيسية")}</Link><span aria-hidden="true">/</span><span className="text-foreground">{title}</span></nav>
      <header className="relative overflow-hidden rounded-[1.75rem] bg-[#071938] px-6 py-12 text-white sm:px-10 sm:py-16 lg:px-14"><div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(27,116,227,0.38),transparent_46%)]" /><div className="relative max-w-3xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-cyan-100"><FileText className="h-4 w-4" aria-hidden="true" />{t("STORE INFORMATION", "معلومات المتجر")}</span><h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{policy?.title || title}</h1><p className="mt-4 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">{kind === "privacy" ? t("Information about how Computechs handles customer information.", "معلومات عن كيفية تعامل كمبيوتركس مع بيانات العملاء.") : t("Information about using the Computechs store.", "معلومات عن استخدام متجر كمبيوتركس.")}</p></div></header>
      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_14rem] lg:items-start">
        <div className="space-y-4">
          {sections.length ? sections.map((block) => <section key={block.id} className="rounded-2xl border border-border bg-card p-6 sm:p-8"><h2 className="text-xl font-semibold tracking-tight">{block.title}</h2><p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-muted sm:text-base">{block.body}</p></section>) : <section className="rounded-2xl border border-border bg-card p-6 sm:p-8"><h2 className="text-xl font-semibold">{t("Policy details are being updated", "يتم تحديث تفاصيل السياسة")}</h2><p className="mt-3 text-sm leading-7 text-muted">{t("Please contact our team for the current details. We will publish the complete policy here once it is approved.", "يرجى التواصل مع فريقنا لمعرفة التفاصيل الحالية. سننشر السياسة الكاملة هنا بعد اعتمادها.")}</p></section>}
          <section className="rounded-2xl bg-[#0b2148] p-6 text-white sm:p-8"><h2 className="text-xl font-semibold">{t("Questions about this page?", "هل لديك سؤال حول هذه الصفحة؟")}</h2><p className="mt-2 text-sm leading-6 text-slate-300">{t("Our team can help with a specific order or request.", "يمكن لفريقنا مساعدتك بشأن طلب أو استفسار محدد.")}</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/contact" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0b2148] hover:bg-cyan-50">{t("Contact us", "تواصل معنا")}<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></Link>{contact.email ? <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold hover:bg-white/10"><Mail className="h-4 w-4" aria-hidden="true" />{t("Email support", "راسل الدعم")}</a> : null}</div></section>
        </div>
        <aside className="rounded-2xl border border-border bg-surface-subtle p-5 lg:sticky lg:top-28"><h2 className="text-sm font-semibold">{t("Helpful links", "روابط مفيدة")}</h2><nav className="mt-4 flex flex-col gap-1 text-sm"><Link href={other.href} className="rounded-lg px-3 py-2 text-muted hover:bg-card hover:text-accent">{other.label}</Link><Link href="/returns" className="rounded-lg px-3 py-2 text-muted hover:bg-card hover:text-accent">{t("Returns and exchanges", "الإرجاع والاستبدال")}</Link><Link href="/contact" className="rounded-lg px-3 py-2 text-muted hover:bg-card hover:text-accent">{t("Contact", "تواصل معنا")}</Link></nav></aside>
      </div>
    </main>
  );
}
