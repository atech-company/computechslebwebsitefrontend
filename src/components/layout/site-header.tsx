"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  GitCompareArrows,
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useCompareStore } from "@/stores/compare-store";
import {
  MegaMenu,
  type MegaMenuCategory,
} from "@/components/layout/mega-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { useCartQuery } from "@/hooks/use-cart";
import { useHydrated } from "@/hooks/use-hydrated";
import { DesktopSearch } from "@/components/layout/desktop-search";

const MobileNav = dynamic(
  () => import("@/components/layout/mobile-nav").then((mod) => mod.MobileNav),
  { ssr: false },
);
const SearchDialog = dynamic(
  () => import("@/components/layout/search-dialog").then((mod) => mod.SearchDialog),
  { ssr: false },
);

interface SiteHeaderProps {
  categories?: MegaMenuCategory[];
  cartCount?: number;
  logoUrl?: string;
}

function IconBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#06B6D4] px-1 text-[10px] font-bold text-[#0B1120]">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function SiteHeader({
  categories = [],
  cartCount: cartCountProp,
  logoUrl,
}: SiteHeaderProps) {
  const t = useTranslations("nav");
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const searchOpen = useUiStore((s) => s.searchOpen);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const toggleCartDrawer = useUiStore((s) => s.toggleCartDrawer);
  const wishlistCount = useWishlistStore((s) => s.ids.length);
  const compareCount = useCompareStore((s) => s.ids.length);
  const [mobileNavLoaded, setMobileNavLoaded] = useState(false);
  const [searchLoaded, setSearchLoaded] = useState(false);
  const { data: cart } = useCartQuery();
  const cartCount = cartCountProp ?? cart?.items_count ?? 0;
  const hydrated = useHydrated();

  const navLinks = [
    { href: "/shop" as const, label: t("shop") },
    { href: "/deals" as const, label: t("deals") },
    { href: "/brands" as const, label: t("brands") },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 isolate border-b border-white/10 bg-[#050a35] text-white shadow-[0_12px_30px_rgba(2,6,31,0.12)]">
        <div className="site-container relative hidden h-14 items-center justify-between border-b border-white/10 lg:flex">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
            <MapPin className="h-4 w-4 text-cyan" />
            <span>Lebanon delivery</span>
          </div>

          <Link
            href="/"
            className="absolute left-1/2 top-1/2 h-12 w-52 -translate-x-1/2 -translate-y-1/2"
            aria-label="Computechs home"
          >
            {logoUrl ? (
              <img src={logoUrl} alt="Computechs Technology" className="h-full w-full object-contain" />
            ) : (
              <Image
                src="/computechs-logo.png"
                alt="Computechs Technology"
                fill
                priority
                className="object-cover"
                sizes="208px"
              />
            )}
          </Link>

          <nav className="flex items-center gap-1">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="site-container flex min-h-[4.75rem] flex-wrap items-center gap-2 py-3 sm:gap-3 lg:flex-nowrap lg:gap-5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/10 hover:text-white lg:h-11 lg:w-auto lg:gap-2 lg:rounded-xl lg:border lg:border-white/15 lg:px-4"
            aria-label={t("menu")}
            onClick={() => {
              setMobileNavLoaded(true);
              setMobileNavOpen(true);
            }}
          >
            <Menu className="h-5 w-5" />
            <span className="hidden text-sm font-semibold lg:inline">{t("menu")}</span>
          </Button>

          <Link
            href="/"
            className="relative h-11 w-32 shrink-0 lg:hidden"
            aria-label="Computechs home"
          >
            {logoUrl ? (
              <img src={logoUrl} alt="Computechs Technology" className="h-full w-full object-contain" />
            ) : (
              <Image
                src="/computechs-logo.png"
                alt="Computechs Technology"
                fill
                priority
                  className="object-cover"
                sizes="128px"
              />
            )}
          </Link>

          <DesktopSearch />

          <button
            type="button"
            className="order-5 flex h-11 w-full basis-full items-center gap-3 rounded-full border border-white/20 bg-white px-4 text-start text-sm text-slate-500 lg:hidden"
            aria-label={t("search")}
            onClick={() => {
              setSearchLoaded(true);
              setSearchOpen(true);
            }}
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="truncate">{t("search")}</span>
          </button>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden"
              aria-label={t("search")}
              onClick={() => {
                setSearchLoaded(true);
                setSearchOpen(true);
              }}
            >
              <Search className="h-5 w-5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/10 hover:text-white"
              aria-label={t("account")}
              asChild
            >
              <Link href="/account">
                <User className="h-5 w-5" />
              </Link>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative hidden text-white hover:bg-white/10 hover:text-white sm:inline-flex"
              aria-label={t("wishlist")}
              asChild
            >
              <Link href="/wishlist">
                <Heart className="h-5 w-5" />
                {hydrated ? <IconBadge count={wishlistCount} /> : null}
              </Link>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative hidden text-white hover:bg-white/10 hover:text-white xl:inline-flex"
              aria-label={t("compare")}
              asChild
            >
              <Link href="/compare">
                <GitCompareArrows className="h-5 w-5" />
                {hydrated ? <IconBadge count={compareCount} /> : null}
              </Link>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative text-white hover:bg-white/10 hover:text-white"
              aria-label={t("cart")}
              onClick={() => toggleCartDrawer()}
            >
              <ShoppingCart className="h-5 w-5" />
              <IconBadge count={cartCount} />
            </Button>

            <div className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />

            <ThemeToggle className="hidden text-white hover:bg-white/10 hover:text-white sm:inline-flex" />
            <LocaleSwitcher className="ml-1 hidden border-white/15 bg-white/10 text-white md:inline-flex" />
          </div>
        </div>

        {categories.length > 0 ? (
          <div className="hidden border-t border-white/10 bg-white text-slate-950 lg:block dark:bg-card dark:text-foreground">
            <div className="site-container">
              <MegaMenu categories={categories} />
            </div>
          </div>
        ) : null}
      </header>

      {mobileNavLoaded || mobileNavOpen ? <MobileNav categories={categories} /> : null}
      {searchLoaded || searchOpen ? <SearchDialog /> : null}
    </>
  );
}
