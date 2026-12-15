import { getTranslations } from "next-intl/server";

export async function AnnouncementBar({ message }: { message?: string }) {
  const t = await getTranslations("common");

  return (
    <div className="bg-slate-950 text-center text-xs font-medium tracking-[-0.01em] text-white sm:text-sm dark:bg-slate-950">
      <p className="site-container py-2">
        <span>{message?.trim() || t("announcement")}</span>
      </p>
    </div>
  );
}
