import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { redirect } from "@/i18n/navigation";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  };
}

export default async function CheckoutPage({ params }: Props) {
  const { locale } = await params;
  if ((await getRuntimeStoreControlSettings()).primarySource !== "woocommerce") {
    redirect({ href: "/shop", locale });
  }
  setRequestLocale(locale);
  const t = await getTranslations("checkout");

  return (
    <div className="site-container py-12">
      <div className="mb-10">
        <p className="text-sm font-semibold text-[#0071e3] dark:text-[#2997ff]">
          Computechs
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          {t("title")}
        </h1>
      </div>
      <CheckoutForm />
    </div>
  );
}
