import { TemplateBanner } from "@/components/storefront/published-config";

export default async function CategoryTemplateLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <><TemplateBanner template="category" locale={locale} />{children}</>;
}
