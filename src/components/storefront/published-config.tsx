import Link from "next/link";
import { getPublishedCollections, getPublishedTemplate } from "@/lib/admin/storefront";
import type { TemplateName } from "@/lib/admin/theme";

export async function TemplateBanner({ template, locale }: { template: TemplateName; locale: string }) {
  if (locale !== "en" && locale !== "ar") return null;
  const blocks = await getPublishedTemplate(template, locale);
  if (!blocks.length) return null;
  return <section className="site-container space-y-4 py-8">{blocks.map((block) => <article key={block.id} className="premium-surface p-6"><p className="text-xs font-semibold uppercase tracking-[.14em] text-accent">{block.type.replace("-", " ")}</p>{block.title ? <h2 className="mt-2 text-2xl font-semibold">{block.title}</h2> : null}{block.body ? <p className="mt-2 text-sm text-muted">{block.body}</p> : null}{block.ctaLabel && block.ctaHref ? <Link href={block.ctaHref} className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">{block.ctaLabel}</Link> : null}</article>)}</section>;
}

export async function CollectionStrip({ locale }: { locale: string }) {
  if (locale !== "en" && locale !== "ar") return null;
  const collections = await getPublishedCollections(locale);
  if (!collections.length) return null;
  return <section className="site-container grid gap-3 py-6 sm:grid-cols-2 lg:grid-cols-3">{collections.map((collection) => <a key={collection.key} href={collection.href.startsWith("/") ? `/${locale}${collection.href}` : collection.href} className="premium-surface p-5"><p className="text-xs font-semibold uppercase tracking-[.14em] text-accent">Collection</p><h2 className="mt-2 text-xl font-semibold">{collection.title}</h2>{collection.description ? <p className="mt-2 text-sm text-muted">{collection.description}</p> : null}</a>)}</section>;
}
