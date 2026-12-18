import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountGuest } from "@/components/account/account-guest";
import { AccountShell } from "@/components/account/account-shell";
import { publicAuthConfig } from "@/lib/auth/config";
import { getSessionUser } from "@/lib/auth/session";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("overview") };
}

export default async function AccountOverviewPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const user = await getSessionUser();

  return (
    <AccountShell title={t("overview")} user={user}>
      <div className="space-y-6">
        {user && <Link href={`/${locale}/contact#reviews`} className="inline-flex rounded-full bg-blue-600 px-5 py-3 font-semibold text-white">{locale==="ar"?"أضف تقييمك":"Write a store review"}</Link>}
        <p className="text-muted">
          {user ? t("overviewBodySignedIn") : t("overviewBody")}
        </p>
        {user ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-border p-4">
              <dt className="text-muted">{t("email")}</dt>
              <dd className="mt-1 font-medium">{user.email}</dd>
            </div>
            <div className="rounded-xl border border-border p-4">
              <dt className="text-muted">{t("phone")}</dt>
              <dd className="mt-1 font-medium">{user.phone || "—"}</dd>
            </div>
          </dl>
        ) : (
          <AccountGuest config={publicAuthConfig()} />
        )}
      </div>
    </AccountShell>
  );
}
