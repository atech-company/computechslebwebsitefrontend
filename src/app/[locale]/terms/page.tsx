import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getPolicy, PolicyPage } from "@/components/legal/policy-page";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const policy = await getPolicy("terms", locale);
  return {
    title: locale === "ar" ? "شروط الاستخدام" : "Terms of Use",
    description: locale === "ar" ? "شروط استخدام متجر كمبيوتركس." : "Computechs terms of use and contact information.",
    alternates: localizedAlternates(locale, "/terms"),
    robots: policy?.blocks.length ? undefined : { index: false, follow: true },
  };
}

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PolicyPage kind="terms" locale={locale} />;
}
