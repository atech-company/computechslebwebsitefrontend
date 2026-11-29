import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountShell } from "@/components/account/account-shell";
import { RegisterForm } from "@/components/account/register-form";
import { getSessionUser } from "@/lib/auth/session";
import { redirect } from "@/i18n/navigation";
import { publicAuthConfig } from "@/lib/auth/config";
import { safeAuthReturnPath } from "@/lib/auth/redirect";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("register") };
}

export default async function AccountRegisterPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const user = await getSessionUser();
  if (user) redirect({ href: "/account", locale });

  return (
    <AccountShell title={t("register")} user={user}>
      <RegisterForm
        config={publicAuthConfig()}
        nextPath={safeAuthReturnPath(query.next)}
        googleError={query.error}
      />
    </AccountShell>
  );
}
