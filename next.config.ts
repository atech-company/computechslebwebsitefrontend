import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/hero/cutouts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  images: {
    // Keep source images direct until Hostinger permits Next's server-side
    // optimizer to fetch wp.computechsleb.com reliably. Enabling the optimizer
    // while the WAF blocks it causes broken product images and slow requests.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "wp.computechsleb.com",
        pathname: "/wp-content/uploads/**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
