"use client";

import { useMemo, useState } from "react";
import { ChevronDown, GitCompareArrows, Heart, MessageCircle, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import { cn, formatCategoryDisplayName } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { useCompareStore } from "@/stores/compare-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useHydrated } from "@/hooks/use-hydrated";
import type { MegaMenuCategory } from "@/components/layout/mega-menu";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface MobileNavProps {
  categories: MegaMenuCategory[];
  whatsappUrl?: string;
}

export function MobileNav({ categories, whatsappUrl }: MobileNavProps) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const open = useUiStore((s) => s.mobileNavOpen);
  const setOpen = useUiStore((s) => s.setMobileNavOpen);
  const [expanded, setExpanded] = useState<number | null>(null);
  const hydrated = useHydrated();
  const compareCount = useCompareStore((s) => s.ids.length);
  const wishlistCount = useWishlistStore((s) => s.ids.length);

  const { parents, childrenByParent } = useMemo(() => {
    const parents = categories
      .filter((c) => c.parent === 0)
      .sort((a, b) => a.name.localeCompare(b.name));
    const childrenByParent = new Map<number, MegaMenuCategory[]>();
    for (const cat of categories) {
      if (cat.parent === 0) continue;
      const list = childrenByParent.get(cat.parent) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parent, list);
    }
    for (const [, list] of childrenByParent) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return { parents, childrenByParent };
  }, [categories]);

  function close() {
    setOpen(false);
    setExpanded(null);
  }

  const mainLinks = [
    { href: "/shop" as const, label: t("shop") },
    { href: "/deals" as const, label: t("deals") },
    { href: "/brands" as const, label: t("brands") },
    { href: "/about" as const, label: t("about") },
    { href: "/contact" as const, label: t("contact") },
  ];

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setExpanded(null);
      }}
    >
      <SheetContent side={locale === "ar" ? "right" : "left"} className="storefront-sheet depth-panel w-[min(100%,22rem)] gap-0 p-0">
        <SheetHeader className="border-b border-black/[0.08] px-5 py-4 text-left dark:border-white/10">
          <SheetTitle className="font-semibold tracking-[0.12em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            COMPUTECHS
          </SheetTitle>
        </SheetHeader>

        <div className="native-scroll flex-1 overflow-y-auto px-3 py-4">
          <nav aria-label={t("menu")}>
            <ul className="mb-4 grid grid-cols-3 gap-2">
              {[
                { href: "/account" as const, label: t("account"), icon: User, count: 0 },
                { href: "/wishlist" as const, label: t("wishlist"), icon: Heart, count: hydrated ? wishlistCount : 0 },
                { href: "/compare" as const, label: t("compare"), icon: GitCompareArrows, count: hydrated ? compareCount : 0 },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="depth-nav-item flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card px-1 text-center text-[11px] font-medium text-foreground hover:border-accent hover:bg-surface-subtle"
                  >
                    <span className="relative">
                      <item.icon className="h-5 w-5" />
                      {item.count > 0 ? (
                        <span className="absolute -end-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0071e3] px-1 text-[10px] font-bold text-white">
                          {item.count > 99 ? "99+" : item.count}
                        </span>
                      ) : null}
                    </span>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="space-y-1">
              {mainLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              {whatsappUrl ? (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={close}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    {locale === "ar" ? "تواصل عبر واتساب" : "WhatsApp support"}
                  </a>
                </li>
              ) : null}
            </ul>

            {parents.length > 0 ? (
              <div className="mt-6">
                <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {t("shop")}
                </p>
                <ul className="space-y-1">
                  {parents.map((parent) => {
                    const kids = childrenByParent.get(parent.id) ?? [];
                    const isOpen = expanded === parent.id;

                    return (
                      <li key={parent.id} className="rounded-xl">
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/category/${parent.slug}`}
                            onClick={close}
                            className="min-w-0 flex-1 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                          >
                            {formatCategoryDisplayName(parent, locale)}
                          </Link>
                          {kids.length > 0 ? (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-label={parent.name}
                              onClick={() =>
                                setExpanded(isOpen ? null : parent.id)
                              }
                              className="mr-1 rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 transition-transform",
                                  isOpen && "rotate-180",
                                )}
                              />
                            </button>
                          ) : null}
                        </div>
                        {isOpen && kids.length > 0 ? (
                          <ul className="mb-2 ms-3 space-y-0.5 border-s border-slate-200 ps-3 dark:border-slate-700">
                            {kids.map((child) => (
                              <li key={child.id}>
                                <Link
                                  href={`/category/${child.slug}`}
                                  onClick={close}
                                  className="block rounded-lg px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-[#2563EB] dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                  {formatCategoryDisplayName(child, locale)}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </nav>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 dark:border-slate-700">
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
