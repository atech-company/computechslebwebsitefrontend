import { getTranslations } from "next-intl/server";

export async function AnnouncementBar({ message }: { message?: string }) {
  const t = await getTranslations("common");

  return (
    <div className="bg-[#02061f] text-center text-xs font-medium tracking-[0.01em] text-white sm:text-sm">
      <p className="site-container py-2.5">
        <span>{message?.trim() || t("announcement")}</span>
      </p>
    </div>
  );
}
