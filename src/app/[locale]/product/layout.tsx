import { CollectionStrip, TemplateBanner } from "@/components/storefront/published-config";

export default async function ProductTemplateLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <><TemplateBanner template="product" locale={locale} />{children}</>;
}
