import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { ChristmasExperience } from "@/components/layout/christmas-experience";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  DeferredCartDrawer,
  DeferredSponsorPopup,
} from "@/components/layout/deferred-overlays";
import type { SponsorCampaign } from "@/lib/sponsor-popup";
import type { StoreCategory } from "@/types/woocommerce";

export function SiteShell({
  children,
  categories,
  locale,
  sponsorCampaign,
  announcement,
  logoUrl,
  footerNote,
  supportEmail,
  returnsUrl,
  privacyUrl,
}: {
  children: React.ReactNode;
  categories: StoreCategory[];
  locale?: string;
  sponsorCampaign?: SponsorCampaign | null;
  announcement?: string;
  logoUrl?: string;
  footerNote?: string;
  supportEmail?: string;
  returnsUrl?: string;
  privacyUrl?: string;
}) {
  return (
    <>
      <AnnouncementBar message={announcement} />
      <ChristmasExperience />
      <SiteHeader categories={categories} logoUrl={logoUrl} />
      <main className="flex-1">{children}</main>
      <SiteFooter note={footerNote} supportEmail={supportEmail} returnsUrl={returnsUrl} privacyUrl={privacyUrl} />
      <DeferredCartDrawer />
      {sponsorCampaign && locale ? (
        <DeferredSponsorPopup campaign={sponsorCampaign} locale={locale} />
      ) : null}
    </>
  );
}
