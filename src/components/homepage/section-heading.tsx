import { Link } from "@/i18n/navigation";
import { ChevronRight } from "lucide-react";

export function SectionHeading({
  title,
  href,
  actionLabel,
}: {
  title: string;
  href?: string;
  actionLabel?: string;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
      <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.035em] sm:text-4xl">
        {title}
      </h2>
      {href && actionLabel ? (
        <Link
          href={href}
          className="inline-flex items-center gap-0.5 text-sm font-medium text-[#0071e3] transition hover:text-[#0077ed] dark:text-[#2997ff]"
        >
          {actionLabel}
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
