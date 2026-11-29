import { getTranslations } from "next-intl/server";

export async function AnnouncementBar() {
  const t = await getTranslations("common");

  return (
    <div className="bg-[#1d1d1f] text-center text-xs font-medium tracking-[-0.01em] text-[#f5f5f7] sm:text-sm dark:bg-[#101010]">
      <p className="mx-auto max-w-7xl px-4 py-2">
        <span>{t("announcement")}</span>
      </p>
    </div>
  );
}
