import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountShell } from "@/components/account/account-shell";
import { AccountAddressForm } from "@/components/account/account-address-form";
import { findCustomerById } from "@/lib/auth/customers";
import { getSessionUser } from "@/lib/auth/session";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("addresses") };
}

export default async function AccountAddressesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/account/login?next=/account/addresses`);
  const customer = await findCustomerById(user.id).catch(() => null);

  return (
    <AccountShell title={t("addresses")} user={user}>
      {customer ? (
        <AccountAddressForm billing={customer.billing} />
      ) : (
        <p className="text-sm text-red-600">{t("accountLoadError")}</p>
      )}
    </AccountShell>
  );
}
