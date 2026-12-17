"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useUiStore } from "@/stores/ui-store";
import { useSearchSuggestions } from "@/hooks/use-search-suggestions";
import { formatCategoryDisplayName, getProductCardTitle } from "@/lib/utils";

const HISTORY_KEY = "computechs-recent-searches";

function readHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]") as string[];
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function SearchDialog() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const trimmed = q.trim();
  const { data, isFetching } = useSearchSuggestions(q, open);
  const products = data?.products || [];

  useEffect(() => {
    if (open) setHistory(readHistory());
  }, [open]);

  function remember(term: string) {
    const next = [term, ...readHistory().filter((item) => item !== term)].slice(0, 6);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    setHistory(next);
  }

  function go(href: string, term?: string) {
    if (term) remember(term);
    setOpen(false);
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("search")}</DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Input
            autoFocus
            value={q}
            onChange={(event) => { setQ(event.target.value); setActive(0); }}
            placeholder={t("search")}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => Math.min(value + 1, Math.max(products.length - 1, 0))); }
              if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => Math.max(value - 1, 0)); }
              if (event.key === "Enter" && products[active]) { event.preventDefault(); go(`/product/${products[active].slug}`, trimmed); }
            }}
          />
          {q ? <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 px-2 text-xs font-semibold text-muted" onClick={() => setQ("")} aria-label="Clear search">Clear</button> : null}
        </div>
        {!trimmed && history.length ? (
          <div className="flex flex-wrap items-center gap-2">
            {history.map((term) => <button key={term} type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => setQ(term)}>{term}</button>)}
            <button type="button" className="text-xs font-semibold text-muted" onClick={() => { localStorage.removeItem(HISTORY_KEY); setHistory([]); }}>Clear history</button>
          </div>
        ) : null}
        <div className="max-h-80 space-y-4 overflow-y-auto pt-2">
          {isFetching && trimmed.length >= 2 ? <div className="space-y-2" aria-hidden="true">{[0, 1, 2].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-surface-subtle" />)}</div> : null}
          {data?.categories?.length ? (
            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-muted">Categories</p>
              <ul className="space-y-1">
                {data.categories.map((category) => (
                  <li key={category.id}>
                    <button type="button" className="block w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-surface-subtle" onClick={() => go(`/category/${category.slug}`, trimmed)}>{formatCategoryDisplayName(category, locale)}</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {products.length ? (
            <ul className="space-y-1">
              {products.map((product, index) => (
                <li key={product.id}>
                  <button type="button" className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm ${index === active ? "bg-surface-subtle" : ""}`} onClick={() => go(`/product/${product.slug}`, trimmed)}>
                    {product.image?.src ? <Image src={product.image.src} alt="" width={40} height={40} className="h-10 w-10 rounded object-contain" /> : <span className="h-10 w-10 rounded bg-surface-subtle" />}
                    <span className="min-w-0 flex-1 truncate">{getProductCardTitle(product)}</span>
                    <span className="shrink-0 text-muted">{product.formattedPrice}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {trimmed.length >= 2 && !isFetching && data && !products.length && !data.categories?.length ? (
            <div className="text-sm text-muted">
              <p>No matches for “{trimmed}”.</p>
              <Link href="/shop" className="mt-2 inline-block font-semibold text-accent" onClick={() => setOpen(false)}>Browse categories</Link>
            </div>
          ) : null}
        </div>
        {trimmed ? <button type="button" className="text-sm font-medium text-accent" onClick={() => go(`/search?q=${encodeURIComponent(trimmed)}`, trimmed)}>View all results</button> : null}
      </DialogContent>
    </Dialog>
  );
}
