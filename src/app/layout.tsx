import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { getLocale } from "next-intl/server";
import "./globals.css";
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://computechsleb.com",
  ),
  title: {
    default: "Computechs | Premium Electronics",
    template: "%s | Computechs",
  },
  description:
    "Shop laptops, PC components, monitors, and creative tech from Computechs Lebanon.",
  applicationName: "Computechs",
  creator: "Computechs Technology",
  publisher: "Computechs Technology",
  category: "electronics",
  openGraph: {
    type: "website",
    siteName: "Computechs",
    title: "Computechs | Premium Electronics",
    description:
      "Shop laptops, PC components, monitors, and creative tech from Computechs Lebanon.",
    locale: "en_LB",
    alternateLocale: ["ar_LB"],
    images: [
      {
        url: "/computechs-logo.png",
        width: 612,
        height: 408,
        alt: "Computechs Technology",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Computechs | Premium Electronics",
    description:
      "Shop laptops, PC components, monitors, and creative tech from Computechs Lebanon.",
    images: ["/computechs-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${plexArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
