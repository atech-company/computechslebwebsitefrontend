import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getPolicy, PolicyPage } from "@/components/legal/policy-page";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const policy = await getPolicy("privacy", locale);
  return {
    title: locale === "ar" ? "سياسة الخصوصية" : "Privacy Policy",
    description: locale === "ar" ? "سياسة الخصوصية في متجر كمبيوتركس." : "Computechs privacy policy and contact information.",
    alternates: localizedAlternates(locale, "/privacy"),
    robots: policy?.blocks.length ? undefined : { index: false, follow: true },
  };
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PolicyPage kind="privacy" locale={locale} />;
}
