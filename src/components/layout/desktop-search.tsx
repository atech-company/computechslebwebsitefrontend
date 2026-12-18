"use client";

import Image from "next/image";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { formatCategoryDisplayName, getProductCardTitle } from "@/lib/utils";
import { useSearchSuggestions } from "@/hooks/use-search-suggestions";

export function DesktopSearch() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const blurTimer = useRef<number | null>(null);
  const { query, data, isFetching } = useSearchSuggestions(value, open);
  const entries = [
    ...(data?.categories ?? []).map((item) => ({
      key: `category-${item.id}`,
      href: `/category/${item.slug}` as const,
      label: formatCategoryDisplayName(item, locale),
      type: "category" as const,
      item,
    })),
    ...(data?.products ?? []).map((item) => ({
      key: `product-${item.id}`,
      href: `/product/${item.slug}` as const,
      label: getProductCardTitle(item),
      type: "product" as const,
      item,
    })),
  ];

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    setOpen(false);
  };

  return (
    <div className="store-header-search relative z-10 hidden min-w-0 max-w-2xl flex-1 lg:block">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            blurTimer.current = window.setTimeout(() => setOpen(false), 120);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((index) => Math.min(index + 1, entries.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) => Math.max(index - 1, -1));
            } else if (event.key === "Enter" && activeIndex >= 0) {
              event.preventDefault();
              router.push(entries[activeIndex].href);
              setOpen(false);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={t("search")}
          aria-label={t("search")}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && value.trim().length >= 2}
          aria-controls="desktop-search-results"
          className="h-10 w-full min-w-0 rounded-xl border border-border bg-surface-subtle ps-10 pe-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent focus:bg-card"
        />
      </form>

      {open && value.trim().length >= 2 ? (
        <div
          id="desktop-search-results"
          className="store-header-search-results absolute inset-x-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-xl border border-border bg-card p-2"
          onMouseDown={() => {
            if (blurTimer.current) window.clearTimeout(blurTimer.current);
          }}
        >
          {isFetching && !data ? <p className="px-3 py-4 text-sm text-muted">Searching…</p> : null}
          {!isFetching && query.length >= 2 && data && entries.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted">No results</p>
          ) : null}
          <ul className="max-h-[min(60vh,28rem)] overflow-y-auto">
            {entries.slice(0, 10).map((entry, index) => (
              <li key={entry.key}>
                <Link
                  href={entry.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 text-sm ${index === activeIndex ? "bg-surface-subtle" : "hover:bg-surface-subtle"}`}
                >
                  {entry.type === "product" && entry.item.image?.src ? (
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-border bg-white">
                      <Image src={entry.item.image.src} alt="" fill sizes="40px" className="object-contain" />
                    </span>
                  ) : (
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-surface-subtle text-muted">
                      <Search className="h-4 w-4" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-foreground">{entry.label}</span>
                    <span className="block truncate text-xs text-muted">
                      {entry.type === "product"
                        ? `${entry.item.brands?.[0]?.name ? `${entry.item.brands[0].name} · ` : ""}${entry.item.formattedPrice}`
                        : "Category"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <button type="button" onClick={submit} className="mt-1 w-full rounded-lg border-t border-border px-3 py-2 text-start text-sm font-medium text-accent hover:bg-surface-subtle">
            View all results
          </button>
        </div>
      ) : null}
    </div>
  );
}
