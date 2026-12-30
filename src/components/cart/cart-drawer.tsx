"use client";

import Image from "next/image";
import { useState } from "react";
import { LoaderCircle, Minus, Plus } from "lucide-react";
import { useIsMutating } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/stores/ui-store";
import { useAddToCart, useCartQuery, useRemoveCartItem, useUpdateCartItem } from "@/hooks/use-cart";
import { formatMoney } from "@/lib/utils";

export function CartDrawer() {
  const t = useTranslations("cart");
  const open = useUiStore((s) => s.cartDrawerOpen);
  const setOpen = useUiStore((s) => s.setCartDrawerOpen);
  const { data: cart, isLoading, error, refetch } = useCartQuery();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const addToCart = useAddToCart();
  const addingCount = useIsMutating({ mutationKey: ["cart", "add"] });
  const [undo, setUndo] = useState<{ id: number; quantity: number; name: string } | null>(null);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="storefront-sheet flex w-full flex-col sm:max-w-md">
        <SheetHeader><SheetTitle>{t("title")}</SheetTitle></SheetHeader>
        {addingCount > 0 ? <p className="flex items-center gap-2 text-sm font-medium text-accent" role="status"><LoaderCircle className="h-4 w-4 animate-spin" />{t("adding")}</p> : null}
        {undo ? <p className="flex items-center justify-between gap-2 text-sm">Removed {undo.name}<button type="button" className="font-semibold text-accent" onClick={() => { void addToCart.mutateAsync({ id: undo.id, quantity: undo.quantity }); setUndo(null); }}>Undo</button></p> : null}
        <div className="native-scroll mt-4 flex-1 space-y-4 overflow-y-auto">
          {isLoading ? <div className="space-y-3">{[0, 1].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-surface-subtle" />)}</div> : null}
          {error ? <div className="text-sm"><p>The cart could not be loaded.</p><button type="button" className="mt-2 font-semibold text-accent" onClick={() => void refetch()}>Try again</button></div> : null}
          {!isLoading && cart && cart.items.length === 0 ? <div className="rounded-2xl border border-dashed border-border p-8 text-center"><p className="text-muted">{t("empty")}</p><Button asChild className="mt-4" onClick={() => setOpen(false)}><Link href="/shop">{t("continue")}</Link></Button></div> : null}
          {cart?.items.map((item) => (
            <div key={item.key} className="flex gap-3 border-b border-border pb-4">
              <div className="relative h-20 w-20 overflow-hidden rounded-xl bg-surface-subtle">{item.images[0] ? <Image src={item.images[0].src} alt="" fill className="object-contain p-2" sizes="80px" /> : null}</div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
                {item.show_backorder_badge ? <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">{t("preOrder")}</p> : null}
                {item.variation?.length ? <p className="mt-1 text-xs text-muted">{item.variation.map((entry) => entry.value).join(" · ")}</p> : null}
                <p className="mt-1 text-sm">{formatMoney(item.totals.line_total, item.totals.currency_minor_unit, item.totals.currency_code)}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-border" aria-label="Decrease quantity" onClick={() => item.quantity > 1 ? updateItem.mutate({ key: item.key, quantity: item.quantity - 1 }) : removeItem.mutate({ key: item.key })}><Minus className="h-4 w-4" /></button>
                  <span className="w-6 text-center text-sm">{item.quantity}</span>
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-border" aria-label="Increase quantity" disabled={Boolean(item.quantity_limits?.maximum) && item.quantity >= item.quantity_limits.maximum} onClick={() => updateItem.mutate({ key: item.key, quantity: item.quantity + 1 })}><Plus className="h-4 w-4" /></button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => { setUndo({ id: item.id, quantity: item.quantity, name: item.name }); removeItem.mutate({ key: item.key }); }}>{t("remove")}</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {cart && cart.items.length > 0 ? <div className="mt-auto space-y-3 border-t border-border pt-4 pb-[env(safe-area-inset-bottom)]">
          <div className="flex justify-between text-sm"><span>{t("total")}</span><span className="font-semibold">{formatMoney(cart.totals.total_price, cart.totals.currency_minor_unit, cart.totals.currency_code)}</span></div>
          <Button asChild variant="outline" className="w-full" onClick={() => setOpen(false)}><Link href="/shop">{t("continue")}</Link></Button>
          <Button asChild className="w-full" onClick={() => setOpen(false)}><Link href="/cart">{t("title")}</Link></Button>
          <Button asChild variant="cyan" className="w-full" onClick={() => setOpen(false)}><Link href="/checkout">{t("checkout")}</Link></Button>
        </div> : null}
      </SheetContent>
    </Sheet>
  );
}
