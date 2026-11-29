import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountShell } from "@/components/account/account-shell";
import { getCustomerOrders } from "@/lib/auth/orders";
import { getSessionUser } from "@/lib/auth/session";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("orders") };
}

export default async function AccountOrdersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/account/login?next=/account/orders`);

  const orders = await getCustomerOrders(user.id).catch(() => null);

  return (
    <AccountShell title={t("orders")} user={user}>
      {orders === null ? (
        <p className="text-sm text-red-600">{t("ordersLoadError")}</p>
      ) : orders.length === 0 ? (
        <p className="text-muted">{t("ordersEmpty")}</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article key={order.id} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{t("orderNumber", { number: order.number })}</p>
                  <p className="mt-1 text-sm text-muted">
                    {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(order.date_created))}
                  </p>
                </div>
                <div className="text-end">
                  <p className="font-semibold">
                    {new Intl.NumberFormat(locale, { style: "currency", currency: order.currency }).format(Number(order.total))}
                  </p>
                  <p className="mt-1 text-sm capitalize text-muted">{order.status.replace(/-/g, " ")}</p>
                </div>
              </div>
              {order.line_items?.length ? (
                <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm text-muted">
                  {order.line_items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>{item.name}</span>
                      <span>× {item.quantity}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
