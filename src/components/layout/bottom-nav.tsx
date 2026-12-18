"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { CategoryThumbnail } from "@/components/layout/category-thumbnail";
import type { MegaMenuCategory } from "@/components/layout/mega-menu";
import { Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription } from "@/components/ui/sheet";
import { formatCategoryDisplayName } from "@/lib/utils";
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

export function BottomNav({categories=[]}:{categories?:MegaMenuCategory[]}) {
  const [categoryOpen,setCategoryOpen]=useState(false);
  const locale=useLocale();
  const ar=locale==="ar";
  const parents=categories.filter(c=>c.parent===0);
  const path = usePathname();
  const hydrated = useHydrated();
  const wishlist = useWishlistStore((state) => state.ids.length);
  const toggleCart = useUiStore((state) => state.toggleCartDrawer);
  const { data: cart } = useCartQuery();
  if (path.includes("/checkout")) return null;
  const cartCount = cart?.items_count ?? 0;

  return (
    <>
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-header/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Store">
      <ul className="grid grid-cols-5">
        {links.slice(0, 3).map((item) => {
          const active = item.href === "/" ? path === "/" : path.startsWith(item.href);
          const Icon = item.icon;
          if(item.href==="/shop") return <li key={item.href}><button type="button" aria-label={ar?"الفئات":"Categories"} aria-haspopup="dialog" aria-expanded={categoryOpen} onClick={()=>setCategoryOpen(true)} className={cn("flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold",categoryOpen||path.startsWith("/category")||active?"text-accent":"text-muted")}><LayoutGrid className="h-5 w-5"/>{ar?"الفئات":"Categories"}</button></li>;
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
    <Sheet open={categoryOpen} onOpenChange={setCategoryOpen}>
      <SheetContent side="bottom" className="max-h-[85dvh] gap-3 rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" dir={ar?"rtl":"ltr"}>
        <SheetHeader className="pe-10 text-start"><SheetTitle>{ar?"تسوق حسب الفئة":"Shop by category"}</SheetTitle><SheetDescription>{ar?"اختر فئة لاستكشاف المنتجات":"Choose a category to explore products."}</SheetDescription></SheetHeader>
        <div className="native-scroll min-h-0 overflow-y-auto"><div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{parents.map(category=><Link key={category.id} href={`/category/${category.slug}`} onClick={()=>setCategoryOpen(false)} className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-border bg-card p-2 text-center transition hover:border-accent"><CategoryThumbnail category={category} className="aspect-square w-full max-w-24"/><span className="break-words text-xs font-semibold">{formatCategoryDisplayName(category,locale)}</span></Link>)}</div>{!parents.length&&<p className="py-4 text-sm text-muted">{ar?"لا توجد فئات متاحة حالياً":"No categories available right now."}</p>}</div>
        <Link href="/shop" onClick={()=>setCategoryOpen(false)} className="rounded-xl bg-accent p-3 text-center text-sm font-semibold text-white">{ar?"عرض جميع المنتجات":"View all products"}</Link>
      </SheetContent>
    </Sheet>
    </>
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
  return <a href={href} target="_blank" rel="noreferrer" className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] right-3 z-30 grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-colors hover:bg-[#1da851] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#128C7E] lg:bottom-20" aria-label="Chat on WhatsApp">
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.149-.197.297-.767.967-.94 1.166-.174.198-.347.223-.644.074-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.654-2.058-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.009-.372-.011-.571-.011-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12.004 21.8h-.004a9.78 9.78 0 0 1-4.985-1.365l-.358-.213-3.707.973.989-3.614-.233-.37a9.78 9.78 0 0 1-1.498-5.2C2.21 6.61 6.602 2.217 12.008 2.217a9.73 9.73 0 0 1 6.929 2.873 9.74 9.74 0 0 1 2.87 6.93c-.003 5.4-4.4 9.78-9.803 9.78zm8.35-18.144A11.69 11.69 0 0 0 12.01.2C5.5.2.2 5.496.197 12.006c0 2.081.544 4.113 1.577 5.903L.1 24l6.232-1.634A11.8 11.8 0 0 0 12 23.808h.005c6.508 0 11.807-5.297 11.81-11.808a11.73 11.73 0 0 0-3.46-8.344z"/>
    </svg>
  </a>;
}
