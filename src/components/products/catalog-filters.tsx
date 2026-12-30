"use client";

import type { FormEvent, ReactNode } from "react";
import { useCallback, useRef, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  BadgeDollarSign,
  Boxes,
  ChevronDown,
  LayoutGrid,
  PackageCheck,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatCategoryDisplayName } from "@/lib/utils";
import {
  GRID_VIEW_OPTIONS,
  PER_PAGE_OPTIONS,
  buildCatalogQuery,
  parseGridView,
  parsePerPage,
  parseSortSelect,
  sortSelectValue,
  type CatalogSearchParams,
} from "@/lib/catalog";
import type { StoreCategory } from "@/types/woocommerce";
import type { CatalogFacet } from "@/lib/woocommerce/products";

interface CatalogFiltersProps {
  values: CatalogSearchParams;
  categories?: StoreCategory[];
  showSearch?: boolean;
  showOnSale?: boolean;
  showCategory?: boolean;
  hiddenFields?: Record<string, string>;
  resultCount?: number;
  facets?: CatalogFacet[];
  children: ReactNode;
}

const selectClass =
  "h-12 w-full rounded-2xl border border-[#d2d2d7] bg-white px-4 text-sm text-[#1d1d1f] outline-none transition hover:border-[#b8b8bd] focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/15 dark:border-[#48484a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]";

export function CatalogFilters({
  values,
  categories = [],
  showSearch = true,
  showOnSale = true,
  showCategory = true,
  hiddenFields,
  resultCount,
  facets = [],
  children,
}: CatalogFiltersProps) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const mobilePopoverRef = useRef<HTMLDivElement>(null);
  const view = parseGridView(values.view);
  const perPage = parsePerPage(values.per_page);

  const pushFilters = useCallback(
    (next: CatalogSearchParams) => {
      const qs = buildCatalogQuery(
        { ...values, ...next, page: undefined },
        hiddenFields,
      );
      startTransition(() => router.push(`${pathname}${qs}`));
    },
    [hiddenFields, pathname, router, values],
  );

  const clearFilters = () =>
    pushFilters({
      ...Object.fromEntries(facets.map((facet) => [facet.key, undefined])),
      q: undefined,
      category: hiddenFields?.category,
      min_price: undefined,
      max_price: undefined,
      stock_status: undefined,
      on_sale: hiddenFields?.on_sale,
      per_page: values.per_page,
      view: values.view,
      orderby: values.orderby,
      order: values.order,
    });

  const activeChips: Array<{
    key: string;
    label: string;
    clear: CatalogSearchParams;
  }> = [];
  if (values.q) {
    activeChips.push({
      key: "q",
      label: t("searchChip", { value: values.q }),
      clear: { q: undefined },
    });
  }
  if (values.on_sale === "true") {
    activeChips.push({
      key: "sale",
      label: t("onSale"),
      clear: { on_sale: undefined },
    });
  }
  if (values.stock_status === "instock") {
    activeChips.push({
      key: "stock",
      label: t("inStock"),
      clear: { stock_status: undefined },
    });
  }
  if (values.stock_status === "outofstock") {
    activeChips.push({
      key: "oos",
      label: t("outOfStock"),
      clear: { stock_status: undefined },
    });
  }
  if (values.min_price || values.max_price) {
    activeChips.push({
      key: "price",
      label: t("priceChip", {
        min: values.min_price || "0",
        max: values.max_price || "∞",
      }),
      clear: { min_price: undefined, max_price: undefined },
    });
  }
  if (showCategory && values.category && !hiddenFields?.category) {
    const category = categories.find(
      (item) => String(item.id) === values.category,
    );
    activeChips.push({
      key: "category",
      label: category?.name || t("category"),
      clear: { category: undefined },
    });
  }
  for (const facet of facets) {
    const selected = (values[facet.key] || "").split(",").filter(Boolean);
    for (const value of selected) {
      const option = facet.options.find((item) => item.value === value);
      if (option) activeChips.push({ key: `${facet.key}-${value}`, label: option.label, clear: { [facet.key]: selected.filter((item) => item !== value).join(",") || undefined } });
    }
  }

  const handleFilterSubmit = (
    event: FormEvent<HTMLFormElement>,
    closeMobile = false,
  ) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const facetValues = Object.fromEntries(
      facets.map((facet) => [
        facet.key,
        form.getAll(facet.key).map(String).join(",") || undefined,
      ]),
    );
    pushFilters({
      q: String(form.get("q") || "") || undefined,
      category: String(form.get("category") || "") || undefined,
      min_price: String(form.get("min_price") || "") || undefined,
      max_price: String(form.get("max_price") || "") || undefined,
      stock_status: String(form.get("stock_status") || "") || undefined,
      on_sale: form.get("on_sale") === "true" ? "true" : undefined,
      orderby: values.orderby,
      order: values.order,
      per_page: values.per_page,
      view: values.view,
      ...(closeMobile ? facetValues : {}),
    });
    if (closeMobile) mobilePopoverRef.current?.hidePopover();
  };

  const filterPanel = (idPrefix: string, closeMobile = false) => (
    <div className="depth-panel premium-surface overflow-hidden">
      <div className="border-b border-border bg-surface-subtle px-5 py-5">
        <div className="relative flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card">
            <SlidersHorizontal className="h-5 w-5 text-accent" />
          </span>
          <div>
            <p className="font-semibold">{t("refine")}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {t("refineDescription")}
            </p>
          </div>
        </div>
      </div>

      <form
        key={`${idPrefix}-${buildCatalogQuery(values, hiddenFields)}`}
        className="space-y-6 p-5"
        method="get"
        onSubmit={(event) => handleFilterSubmit(event, closeMobile)}
      >
        {(["orderby", "order", "per_page", "view"] as const).map((name) =>
          values[name] ? <input key={name} type="hidden" name={name} value={values[name]} /> : null,
        )}
        {hiddenFields
          ? Object.entries(hiddenFields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))
          : null}

        {showSearch ? (
          <div>
            <label
              htmlFor={`${idPrefix}-search`}
              className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500"
            >
            <Search className="h-3.5 w-3.5 text-[#0071e3]" />
              {t("search")}
            </label>
            <Input
              id={`${idPrefix}-search`}
              name="q"
              defaultValue={values.q ?? ""}
              placeholder={t("searchPlaceholder")}
              className="h-12 rounded-2xl"
            />
          </div>
        ) : null}

        {showCategory ? (
          <div>
            <label
              htmlFor={`${idPrefix}-category`}
              className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500"
            >
            <Boxes className="h-3.5 w-3.5 text-[#0071e3]" />
              {t("category")}
            </label>
            <select
              id={`${idPrefix}-category`}
              name="category"
              defaultValue={values.category ?? ""}
              className={selectClass}
            >
              <option value="">{t("allCategories")}</option>
              {categories.map((category) => (
                <option key={category.id} value={String(category.id)}>
                  {formatCategoryDisplayName(category, locale)}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {facets.map((facet) => {
          const selected = (values[facet.key] || "").split(",").filter(Boolean);
          const visible = facet.options.filter(
            (option, index) => index < 7 || selected.includes(option.value),
          );
          return <details key={facet.key} className="group rounded-xl border border-border bg-card/50" open>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-sm font-semibold capitalize marker:content-none">
              {facet.label}<ChevronDown className="h-4 w-4 text-muted transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="space-y-1 border-t border-border px-3.5 pb-3 pt-2">
              {visible.map((option) => {
                const checked = selected.includes(option.value);
                return <label key={option.value} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1.5 text-sm hover:bg-surface-subtle">
                  <span className="flex min-w-0 items-center gap-2"><input
                    type="checkbox"
                    name={facet.key}
                    value={option.value}
                    checked={closeMobile ? undefined : checked}
                    defaultChecked={closeMobile ? checked : undefined}
                    onChange={closeMobile ? undefined : () => {
                      const next = checked
                        ? selected.filter((item) => item !== option.value)
                        : [...selected, option.value];
                      pushFilters({ [facet.key]: next.join(",") || undefined });
                    }}
                    className="h-4 w-4 rounded border-border accent-accent"
                  /><span className="truncate">{option.label}</span></span><span className="text-xs tabular-nums text-muted">{option.count}</span>
                </label>;
              })}
              {facet.options.length > visible.length ? <p className="px-1 pt-1 text-xs text-muted">{facet.options.length - visible.length} more values available</p> : null}
            </div>
          </details>;
        })}

        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            <BadgeDollarSign className="h-3.5 w-3.5 text-[#0071e3]" />
            {t("price")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Input
              name="min_price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={values.min_price ?? ""}
              placeholder={t("minPrice")}
              aria-label={t("minPrice")}
              className="h-12 rounded-2xl"
            />
            <Input
              name="max_price"
              type="number"
              min={0}
              step="0.01"
              defaultValue={values.max_price ?? ""}
              placeholder={t("maxPrice")}
              aria-label={t("maxPrice")}
              className="h-12 rounded-2xl"
            />
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            <PackageCheck className="h-3.5 w-3.5 text-[#0071e3]" />
            {t("availability")}
          </legend>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-subtle p-1.5">
            {[
              ["", t("all")],
              ["instock", t("inStock")],
              ["outofstock", t("outOfStock")],
            ].map(([value, label]) => (
              <label key={value || "all"} className="cursor-pointer">
                <input
                  type="radio"
                  name="stock_status"
                  value={value}
                  defaultChecked={(values.stock_status ?? "") === value}
                  className="peer sr-only"
                />
                <span className="flex min-h-9 items-center justify-center rounded-lg px-2 text-center text-[11px] font-semibold text-muted transition-colors peer-checked:bg-card peer-checked:text-accent">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {showOnSale ? (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm font-semibold text-amber-950 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              {t("onSale")}
            </span>
            <input
              type="checkbox"
              name="on_sale"
              value="true"
              defaultChecked={values.on_sale === "true"}
              className="h-4 w-4 rounded border-amber-300 accent-amber-500"
            />
          </label>
        ) : null}

        <div className="grid grid-cols-[1fr_auto] gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
          <Button type="submit" className="h-11">
            <SlidersHorizontal className="h-4 w-4" />
            {t("apply")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-11 w-11"
            aria-label={t("clearAll")}
            title={t("clearAll")}
            onClick={() => {
              clearFilters();
              if (closeMobile) mobilePopoverRef.current?.hidePopover();
            }}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );

  return (
    <div
      className={cn(
        "grid gap-7 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start",
        pending && "pointer-events-none opacity-70",
      )}
      aria-busy={pending}
    >
      <aside className="hidden lg:sticky lg:top-24 lg:block">
        {filterPanel("desktop")}
      </aside>

      <section className="min-w-0">
        <div className="mobile-no-backdrop sticky top-[58px] z-20 rounded-xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur lg:static lg:bg-card lg:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl lg:hidden"
                popoverTarget="catalog-mobile-filter-popover"
                popoverTargetAction="show"
              >
                <SlidersHorizontal className="h-4 w-4 text-cyan-600" />
                {t("filters")}
                {activeChips.length ? (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cyan-600 px-1 text-[10px] font-bold text-white">
                    {activeChips.length}
                  </span>
                ) : null}
              </Button>

              <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300">
                  <Boxes className="h-4 w-4" />
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {typeof resultCount === "number"
                    ? t("resultCount", { count: resultCount })
                    : t("products")}
                </span>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
              <label className="sr-only" htmlFor="catalog-sort">
                {t("sort")}
              </label>
              <select
                id="catalog-sort"
                value={sortSelectValue(values.orderby, values.order)}
                className={cn(selectClass, "h-10 min-w-0 flex-1 rounded-xl sm:w-auto sm:min-w-36 sm:flex-none")}
                onChange={(event) => {
                  const sort = parseSortSelect(event.target.value);
                  pushFilters({ orderby: sort.orderby, order: sort.order });
                }}
              >
                <option value="date-desc">{t("sortNewest")}</option>
                <option value="popularity-desc">{t("sortPopular")}</option>
                <option value="price-asc">{t("priceLowHigh")}</option>
                <option value="price-desc">{t("priceHighLow")}</option>
                <option value="title-asc">{t("sortName")}</option>
              </select>

              <label className="sr-only" htmlFor="catalog-per-page">
                {t("itemsPerPage")}
              </label>
              <select
                id="catalog-per-page"
                value={String(perPage)}
                className={cn(
                  selectClass,
                  "hidden h-10 w-auto rounded-xl sm:block",
                )}
                onChange={(event) =>
                  pushFilters({ per_page: event.target.value })
                }
              >
                {PER_PAGE_OPTIONS.map((number) => (
                  <option key={number} value={number}>
                    {t("perPage", { count: number })}
                  </option>
                ))}
              </select>

              <div
                className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900 sm:inline-flex"
                role="group"
                aria-label={t("columns")}
              >
                <LayoutGrid className="mx-1 h-3.5 w-3.5 text-slate-400" />
                {GRID_VIEW_OPTIONS.map((columns) => (
                  <button
                    key={columns}
                    type="button"
                    aria-pressed={view === columns}
                    aria-label={t("columnCount", { count: columns })}
                    className={cn(
                      "h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition",
                      view === columns
                        ? "bg-slate-950 text-white shadow-sm dark:bg-cyan-500 dark:text-slate-950"
                        : "text-slate-500 hover:bg-white dark:hover:bg-slate-800",
                    )}
                    onClick={() => pushFilters({ view: String(columns) })}
                  >
                    {columns}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-2 text-xs font-medium text-muted sm:hidden" aria-live="polite">
            {typeof resultCount === "number"
              ? t("resultCount", { count: resultCount })
              : t("products")}
          </p>

          {activeChips.length ? (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-200"
                  onClick={() => pushFilters(chip.clear)}
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                className="px-2 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                onClick={clearFilters}
              >
                {t("clearAll")}
              </button>
            </div>
          ) : null}
        </div>

        <div
          id="catalog-mobile-filter-popover"
          ref={mobilePopoverRef}
          popover="auto"
          role="dialog"
          aria-label={t("filters")}
          dir={locale === "ar" ? "rtl" : "ltr"}
          className="catalog-mobile-popover native-scroll"
        >
          <button
            type="button"
            popoverTarget="catalog-mobile-filter-popover"
            popoverTargetAction="hide"
            className="absolute end-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-foreground"
            aria-label={t("closeFilters")}
          >
            <X className="h-4 w-4" />
          </button>
          {filterPanel("mobile", true)}
        </div>

        <div className="mt-6">{children}</div>
      </section>
    </div>
  );
}
