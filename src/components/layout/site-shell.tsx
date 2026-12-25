import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { BottomNav, CompareBar, WhatsAppButton } from "@/components/layout/bottom-nav";
import { ChristmasExperience } from "@/components/layout/christmas-experience";
import { SiteHeader } from "@/components/layout/site-header";
import { PageTransition } from "@/components/layout/page-transition";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  DeferredCartDrawer,
  DeferredSponsorPopup,
} from "@/components/layout/deferred-overlays";
import type { SponsorCampaign } from "@/lib/sponsor-popup";
import type { StoreCategory } from "@/types/woocommerce";

export function SiteShell({
  children,
  cartEnabled = true,
  categories,
  locale,
  sponsorCampaign,
  announcement,
  logoUrl,
  footerNote,
  supportEmail,
  returnsUrl,
  privacyUrl,
  seasonalEnabled = true,
  whatsappUrl,
}: {
  children: React.ReactNode;
  cartEnabled?: boolean;
  categories: StoreCategory[];
  locale?: string;
  sponsorCampaign?: SponsorCampaign | null;
  announcement?: string;
  logoUrl?: string;
  footerNote?: string;
  supportEmail?: string;
  returnsUrl?: string;
  privacyUrl?: string;
  seasonalEnabled?: boolean;
  whatsappUrl?: string;
}) {
  return (
    <>
      <AnnouncementBar message={announcement} />
      {seasonalEnabled ? <ChristmasExperience /> : null}
      <SiteHeader categories={categories} logoUrl={logoUrl} whatsappUrl={whatsappUrl} cartEnabled={cartEnabled} />
      <main className="flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0"><PageTransition>{children}</PageTransition></main>
      <SiteFooter note={footerNote} supportEmail={supportEmail} returnsUrl={returnsUrl} privacyUrl={privacyUrl} />
      {cartEnabled ? <DeferredCartDrawer /> : null}
      <BottomNav cartEnabled={cartEnabled} />
      <CompareBar />
      <WhatsAppButton href={whatsappUrl} />
      {sponsorCampaign && locale ? (
        <DeferredSponsorPopup campaign={sponsorCampaign} locale={locale} />
      ) : null}
    </>
  );
}
