"use client";

import Image from "next/image";
import { useState } from "react";
import { AlertCircle, LoaderCircle, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCartQuery,
  useCouponMutation,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/hooks/use-cart";
import { formatMoney } from "@/lib/utils";

export default function CartPage() {
  const t = useTranslations("cart");
  const { data: cart, isLoading, error, refetch } = useCartQuery();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const coupon = useCouponMutation();
  const [code, setCode] = useState("");

  if (isLoading) {
    return <div className="site-container py-10" role="status"><span className="sr-only">Loading cart</span><div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr]"><div className="space-y-4">{Array.from({ length: 3 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-2xl bg-surface-subtle motion-reduce:animate-none" />)}</div><div className="h-72 animate-pulse rounded-2xl bg-surface-subtle motion-reduce:animate-none" /></div></div>;
  }
  if (error) {
    return (
      <div className="site-container grid min-h-[50vh] place-items-center py-12"><section className="max-w-md rounded-2xl border border-border bg-card p-8 text-center"><AlertCircle className="mx-auto h-10 w-10 text-danger"/><h1 className="mt-4 text-xl font-semibold">Your cart could not be loaded</h1><p className="mt-2 text-sm text-muted">{(error as Error).message}</p><Button className="mt-5" onClick={() => void refetch()}><LoaderCircle className="h-4 w-4"/>Try again</Button></section></div>
    );
  }
  if (!cart || cart.items.length === 0) {
    return (
      <div className="site-container grid min-h-[55vh] place-items-center py-12 text-center">
        <section className="max-w-lg rounded-2xl border border-border bg-card p-8 sm:p-12">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-surface-subtle text-accent"><ShoppingBag className="h-7 w-7" aria-hidden="true"/></span>
        <h1 className="text-4xl font-semibold tracking-[-0.04em]">{t("title")}</h1>
        <p className="mt-4 text-muted">{t("empty")}</p>
        <Button asChild className="mt-6">
          <Link href="/shop">{t("continue")}</Link>
        </Button>
        </section>
      </div>
    );
  }

  const totals = cart.totals;

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1.4fr_0.8fr] sm:px-6 lg:px-8">
      <div className="min-w-0">
        <h1 className="text-4xl font-semibold tracking-[-0.04em]">{t("title")}</h1>
        <ul className="mt-8 space-y-6">
          {cart.items.map((item) => (
            <li
              key={item.key}
              className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
            >
              <div className="relative h-24 w-24 overflow-hidden rounded-2xl bg-[#f5f5f7] dark:bg-[#2c2c2e]">
                {item.images[0] ? (
                  <Image
                    src={item.images[0].src}
                    alt={item.name}
                    fill
                    className="object-contain p-2"
                    sizes="96px"
                  />
                ) : null}
              </div>
              <div className="flex-1">
                <p className="font-medium">{item.name}</p>
                {item.show_backorder_badge ? <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">{t("preOrder")}</p> : null}
                <p className="mt-1 text-sm">
                  {formatMoney(
                    item.totals.line_total,
                    item.totals.currency_minor_unit,
                    item.totals.currency_code,
                  )}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    defaultValue={item.quantity}
                    aria-label={`Quantity for ${item.name}`}
                    className="h-10 w-20 rounded-full border border-border bg-card px-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20"
                    onBlur={(e) => {
                      const quantity = Number(e.target.value);
                      if (quantity > 0 && quantity !== item.quantity) {
                        updateItem.mutate({ key: item.key, quantity });
                      }
                    }}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`${t("remove")}: ${item.name}`}
                    onClick={() => removeItem.mutate({ key: item.key })}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {t("remove")}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="premium-surface h-fit p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold">{t("total")}</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>{t("subtotal")}</dt>
            <dd>
              {formatMoney(
                totals.total_items,
                totals.currency_minor_unit,
                totals.currency_code,
              )}
            </dd>
          </div>
          {Number(totals.total_discount) > 0 ? (
            <div className="flex justify-between text-cyan-700 dark:text-cyan-300">
              <dt>Discount</dt>
              <dd>
                -
                {formatMoney(
                  totals.total_discount,
                  totals.currency_minor_unit,
                  totals.currency_code,
                )}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>{t("total")}</dt>
            <dd>
              {formatMoney(
                totals.total_price,
                totals.currency_minor_unit,
                totals.currency_code,
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex gap-2">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t("coupon")}
          />
          <Button
            type="button"
            variant="outline"
            disabled={!code || coupon.isPending}
            onClick={() =>
              coupon.mutate({ code, action: "apply" }, { onSuccess: () => setCode("") })
            }
          >
            {t("apply")}
          </Button>
        </div>
        {cart.coupons.map((c) => (
          <div key={c.code} className="mt-2 flex items-center justify-between text-sm">
            <span>{c.code}</span>
            <button
              type="button"
              className="text-red-600"
              onClick={() => coupon.mutate({ code: c.code, action: "remove" })}
            >
              Remove
            </button>
          </div>
        ))}

        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/checkout">{t("checkout")}</Link>
        </Button>
        <div className="mt-5 grid gap-2 border-t border-border pt-4 text-xs text-muted">
          <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-success" aria-hidden="true"/>Secure checkout</p>
          <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-accent" aria-hidden="true"/>Fast delivery across Lebanon</p>
        </div>
      </aside>
    </div>
  );
}
