"use client";

import { GitCompareArrows, Heart, Home, LayoutGrid, ShoppingCart, UserRound } from "lucide-react";
import { usePathname } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { useCartQuery } from "@/hooks/use-cart";
import { useHydrated } from "@/hooks/use-hydrated";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useCompareStore } from "@/stores/compare-store";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shop", label: "Categories", icon: LayoutGrid },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account", label: "Account", icon: UserRound },
] as const;

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-cyan-400 px-1 text-[10px] font-bold text-slate-950">{count > 99 ? "99+" : count}</span>;
}

export function BottomNav() {
  const path = usePathname();
  const hydrated = useHydrated();
  const wishlist = useWishlistStore((state) => state.ids.length);
  const toggleCart = useUiStore((state) => state.toggleCartDrawer);
  const { data: cart } = useCartQuery();
  if (path.includes("/checkout")) return null;
  const cartCount = cart?.items_count ?? 0;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-header/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Store">
      <ul className="grid grid-cols-5">
        {links.slice(0, 3).map((item) => {
          const active = item.href === "/" ? path === "/" : path.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link href={item.href} className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold", active ? "text-accent" : "text-muted")} aria-current={active ? "page" : undefined}>
                <span className="relative"><Icon className="h-5 w-5" />{item.href === "/wishlist" && hydrated ? <Badge count={wishlist} /> : null}</span>
                {item.label}
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" className="relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-muted" onClick={() => toggleCart()} aria-label="Cart">
            <span className="relative"><ShoppingCart className="h-5 w-5" /><Badge count={cartCount} /></span>
            Cart
          </button>
        </li>
        <li>
          <Link href="/account" className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold", path.startsWith("/account") ? "text-accent" : "text-muted")} aria-current={path.startsWith("/account") ? "page" : undefined}>
            <UserRound className="h-5 w-5" />
            Account
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export function CompareBar() {
  const path = usePathname();
  const hydrated = useHydrated();
  const count = useCompareStore((state) => state.ids.length);
  if (!hydrated || count < 1 || path.includes("/checkout") || path.startsWith("/compare")) return null;
  return (
    <Link href="/compare" className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 z-30 inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-950 px-4 text-sm font-semibold text-white shadow-lg lg:bottom-4">
      <GitCompareArrows className="h-4 w-4" />
      Compare {count}
    </Link>
  );
}

export function WhatsAppButton({ href }: { href?: string }) {
  const path = usePathname();
  if (!href || path.includes("/checkout")) return null;
  return <a href={href} target="_blank" rel="noreferrer" className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] right-3 z-30 grid h-12 w-12 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white shadow-lg lg:bottom-20" aria-label="WhatsApp">WA</a>;
}
