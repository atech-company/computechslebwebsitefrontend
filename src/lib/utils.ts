import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toMinorUnits(major: number, minorUnit: number): number {
  if (!Number.isFinite(major) || !Number.isFinite(minorUnit)) return 0;
  return Math.round(major * 10 ** minorUnit);
}

export function formatMoney(
  amountMinor: string | number,
  minorUnit: number,
  currencyCode: string,
  locale = "en-US",
): string {
  const value =
    typeof amountMinor === "string"
      ? Number.parseInt(amountMinor, 10)
      : amountMinor;
  const amount = value / 10 ** minorUnit;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function discountPercent(
  regularMinor: string | number,
  saleMinor: string | number,
): number | null {
  const regular =
    typeof regularMinor === "string"
      ? Number.parseInt(regularMinor, 10)
      : regularMinor;
  const sale =
    typeof saleMinor === "string" ? Number.parseInt(saleMinor, 10) : saleMinor;
  if (!regular || sale >= regular) return null;
  return Math.round(((regular - sale) / regular) * 100);
}

export function decodeHtmlEntities(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    quot: '"',
    apos: "'",
    nbsp: " ",
    ndash: "–",
    mdash: "—",
    trade: "™",
    reg: "®",
    Prime: "″",
  };

  return value
    .replace(/&#(x?[0-9a-f]+);/gi, (_, code: string) => {
      const radix = code.toLowerCase().startsWith("x") ? 16 : 10;
      const parsed = Number.parseInt(code.replace(/^x/i, ""), radix);
      return Number.isFinite(parsed) ? String.fromCodePoint(parsed) : "";
    })
    .replace(
      /&([a-z]+);/gi,
      (entity, name: string) => namedEntities[name] ?? entity,
    );
}

export function stripHtml(html: string): string {
  return decodeHtmlEntities(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatProductDisplayName(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/\)(?=\d)/g, ") ")
    .replace(/(\d\s*GB)(?=\d)/gi, "$1 ")
    .replace(/\bRTX\s+RTX\b/gi, "RTX")
    .replace(/\s+/g, " ")
    .trim();
}

export function getProductHeadline(value: string): string {
  const displayName = formatProductDisplayName(value);
  const specMarkers = [
    /\s+RAM\s+\d/i,
    /\s+\d{1,3}\s*GB\b/i,
    /\s+\d+(?:\.\d+)?\s*(?:TB|GB)\s*(?:NVMe|SSD|HDD)\b/i,
  ];
  const indices = specMarkers
    .map((pattern) => displayName.search(pattern))
    .filter((index) => index >= 20);

  if (!indices.length) return displayName;
  return displayName.slice(0, Math.min(...indices)).replace(/[\s–—|-]+$/, "").trim();
}

const CATEGORY_LABELS: Record<string, string> = {
  "3d-printer": "3D Printers",
  "3d-printers": "3D Printers",
  accessories: "Accessories",
  "graphic-card": "Graphics Cards",
  "graphics-card": "Graphics Cards",
  "graphics-cards": "Graphics Cards",
  headphones: "Headphones",
  laptops: "Laptops",
  macbooks: "MacBooks",
  network: "Networking",
  networking: "Networking",
  pc: "Desktop PCs",
  screens: "Monitors",
  monitors: "Monitors",
};

export function formatCategoryDisplayName(
  category: { name: string; slug: string },
  locale = "en",
): string {
  if (locale.toLowerCase().startsWith("ar")) return category.name;
  return CATEGORY_LABELS[category.slug.toLowerCase()] ?? category.name;
}

export function getProductCardTitle(
  product: { name: string; categories?: Array<{ name: string; slug: string }> },
): string {
  let title = formatProductDisplayName(product.name);
  const prefixes = (product.categories ?? []).flatMap((category) => [
    category.name,
    formatCategoryDisplayName(category),
  ]);

  for (const prefix of prefixes.sort((a, b) => b.length - a.length)) {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const next = title.replace(new RegExp(`^${escaped}\\s*(?:[-–—:|/]\\s*)?`, "i"), "");
    if (next && next !== title) {
      title = next;
      break;
    }
  }
  return title;
}

export function getProductCardSpecs(product: {
  attributes?: Array<{ name: string; terms: Array<{ name: string }> }>;
  sku?: string;
}): string {
  const terms = (product.attributes ?? [])
    .filter((attribute) => !/^(brand|manufacturer)$/i.test(attribute.name.trim()))
    .flatMap((attribute) => attribute.terms.map((term) => term.name.trim()))
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
    .slice(0, 3);
  return terms.join(" · ") || (product.sku ? `SKU ${product.sku}` : "");
}
