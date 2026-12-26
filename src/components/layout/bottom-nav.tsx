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

export function BottomNav({ cartEnabled = true }: { cartEnabled?: boolean }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const wishlist = useWishlistStore((state) => state.ids.length);
  const toggleCart = useUiStore((state) => state.toggleCartDrawer);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const { data: cart } = useCartQuery(cartEnabled);
  if (path.includes("/checkout")) return null;
  const cartCount = cart?.items_count ?? 0;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-header/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Store">
      <ul className={cn("grid", cartEnabled ? "grid-cols-5" : "grid-cols-4")}>
        {links.slice(0, 3).map((item) => {
          const active = item.href === "/" ? path === "/" : path.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              {item.href === "/shop" ? (
                <button
                  type="button"
                  className={cn("relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold", active ? "text-accent" : "text-muted")}
                  aria-label="Categories"
                  onClick={() => setMobileNavOpen(true)}
                >
                  <Icon className="h-5 w-5" />
                  Categories
                </button>
              ) : (
                <Link href={item.href} className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold", active ? "text-accent" : "text-muted")} aria-current={active ? "page" : undefined}>
                  <span className="relative"><Icon className="h-5 w-5" />{item.href === "/wishlist" && hydrated ? <Badge count={wishlist} /> : null}</span>
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
        {cartEnabled ? <li>
          <button type="button" className="relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-muted" onClick={() => toggleCart()} aria-label="Cart">
            <span className="relative"><ShoppingCart className="h-5 w-5" /><Badge count={cartCount} /></span>
            Cart
          </button>
        </li> : null}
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
  return <a href={href} target="_blank" rel="noreferrer" className="fixed bottom-20 right-4 z-30 hidden h-12 w-12 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-colors hover:bg-[#1da851] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#128C7E] lg:grid" aria-label="Chat on WhatsApp">
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.149-.197.297-.767.967-.94 1.166-.174.198-.347.223-.644.074-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.654-2.058-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.009-.372-.011-.571-.011-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12.004 21.8h-.004a9.78 9.78 0 0 1-4.985-1.365l-.358-.213-3.707.973.989-3.614-.233-.37a9.78 9.78 0 0 1-1.498-5.2C2.21 6.61 6.602 2.217 12.008 2.217a9.73 9.73 0 0 1 6.929 2.873 9.74 9.74 0 0 1 2.87 6.93c-.003 5.4-4.4 9.78-9.803 9.78zm8.35-18.144A11.69 11.69 0 0 0 12.01.2C5.5.2.2 5.496.197 12.006c0 2.081.544 4.113 1.577 5.903L.1 24l6.232-1.634A11.8 11.8 0 0 0 12 23.808h.005c6.508 0 11.807-5.297 11.81-11.808a11.73 11.73 0 0 0-3.46-8.344z"/>
    </svg>
  </a>;
}
