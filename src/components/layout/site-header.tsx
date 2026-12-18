"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  GitCompareArrows,
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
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
  const locale = useLocale();
  const companyLinks = [
    { href: "/about" as const, label: locale === "ar" ? "من نحن" : "About Us" },
    { href: "/contact" as const, label: locale === "ar" ? "تواصل معنا" : "Contact Us" },
  ];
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
      <header className="store-sticky-header sticky top-0 z-50 isolate border-b border-border bg-header">
        <div className="store-header-row site-container relative z-20 flex min-w-0 items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="store-header-menu shrink-0 xl:hidden"
            aria-label={t("menu")}
            onClick={() => {
              setMobileNavLoaded(true);
              setMobileNavOpen(true);
            }}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link
            href="/"
            className={`store-header-logo relative flex shrink-0 items-center justify-center bg-logo-surface ${logoUrl ? "store-header-logo-custom" : "store-header-logo-default"}`}
            aria-label="Computechs home"
          >
            {logoUrl ? (
              <img src={logoUrl} alt="Computechs Technology" className="h-full w-full object-contain" />
            ) : (
              <Image
                src="https://wp.computechsleb.com/wp-content/uploads/2026/02/ChatGPT_Image_Dec_7__2025__12_24_50_AM-removebg-preview-removebg-preview.png"
                alt="Computechs Technology"
                width={270}
                height={180}
                priority
                className="store-header-logo-artwork"
              />
            )}
          </Link>

          <nav className="hidden shrink-0 items-center gap-1 xl:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <DesktopSearch />

          <div className="store-header-actions ms-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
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
              className="relative hidden sm:inline-flex"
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
              className="relative"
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
              className="relative"
              aria-label={t("cart")}
              onClick={() => toggleCartDrawer()}
            >
              <ShoppingCart className="h-5 w-5" />
              <IconBadge count={cartCount} />
            </Button>

            <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

            <ThemeToggle className="hidden sm:inline-flex" />
            <LocaleSwitcher className="ml-1 hidden md:inline-flex" />
          </div>
        </div>

        <div className="hidden border-t border-border lg:block">
          <nav aria-label={locale === "ar" ? "عن الشركة" : "Company navigation"} className="site-container flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 py-1 sm:gap-x-5">
            {companyLinks.map(link => <Link key={link.href} href={link.href} className="inline-flex min-h-8 items-center whitespace-nowrap rounded-lg px-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">{link.label}</Link>)}
          </nav>
        </div>

        {categories.length > 0 ? (
          <div className="relative z-10 hidden border-t border-border lg:block">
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
