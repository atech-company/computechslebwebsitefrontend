import { CollectionStrip, TemplateBanner } from "@/components/storefront/published-config";

export default async function ShopTemplateLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <><TemplateBanner template="collection" locale={locale} /><CollectionStrip locale={locale} />{children}</>;
}
