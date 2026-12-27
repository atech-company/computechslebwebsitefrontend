import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getPublishedAdminPage } from "@/lib/admin/pages";

const getPublishedHome = unstable_cache(
  (locale: "en" | "ar") => getPublishedAdminPage("home", locale),
  ["published-home-blocks"],
  { revalidate: 60 },
);

export async function PublishedBlocks({ locale }: { locale: "en" | "ar" }) {
  if (!adminDatabaseConfigured()) return null;
  const page = await getPublishedHome(locale).catch(() => null);
  if (!page?.blocks.length) return null;

  return (
    <section className="site-container content-auto-section space-y-6 py-12 lg:py-16">
      {page.blocks.map((block) => (
        <article key={block.id} className={`premium-surface overflow-hidden p-7 ${block.type === "hero" ? "bg-slate-950 text-white" : ""}`}>
          <div className={block.image ? "grid gap-6 md:grid-cols-2 md:items-center" : "max-w-3xl"}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.15em] text-accent">{block.type.replace("-", " ")}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">{block.title}</h2>
              {block.body ? <p className="mt-3 text-sm leading-6 opacity-75">{block.body}</p> : null}
              {block.ctaLabel && block.ctaHref ? (
                <Link href={block.ctaHref} className="mt-5 inline-flex rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white">
                  {block.ctaLabel}
                </Link>
              ) : null}
            </div>
            {block.image ? (
              <div className="relative aspect-[3/2] max-h-72 overflow-hidden rounded-xl">
                <Image src={block.image} alt={block.title} fill sizes="(max-width: 767px) 100vw, 50vw" className="object-cover" />
              </div>
            ) : null}
          </div>
        </article>
      ))}
    </section>
  );
}
