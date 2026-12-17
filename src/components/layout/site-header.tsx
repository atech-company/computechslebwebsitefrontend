"use client";

import { useEffect, useState } from "react";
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
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { href: "/shop" as const, label: t("shop") },
    { href: "/deals" as const, label: t("deals") },
    { href: "/brands" as const, label: t("brands") },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 isolate border-b border-border bg-header transition-[height] duration-200">
        <div className={`site-container flex items-center gap-3 transition-[height] duration-200 lg:gap-5 ${compact ? "h-14 lg:h-16" : "h-16 lg:h-[4.25rem]"}`}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden"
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
            className={`wp-brand-logo relative shrink-0 overflow-hidden bg-logo-surface transition-all duration-200 ${compact ? "h-9 w-20 sm:h-11 sm:w-32" : "h-11 w-24 sm:h-[3.75rem] sm:w-44"}`}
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
                className="max-w-none"
              />
            )}
          </Link>

          <nav className="hidden items-center gap-1 md:flex lg:hidden xl:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <DesktopSearch />

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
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

        {categories.length > 0 ? (
          <div className="hidden border-t border-border lg:block">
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
