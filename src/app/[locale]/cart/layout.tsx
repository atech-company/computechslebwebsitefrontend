import type { Metadata } from "next";
import { redirect } from "@/i18n/navigation";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function CartLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const settings = await getRuntimeStoreControlSettings();
  if (settings.primarySource !== "woocommerce") {
    const { locale } = await params;
    redirect({ href: "/shop", locale });
  }
  return children;
}
