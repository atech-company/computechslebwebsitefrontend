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
    // Next's optimizer fetches WP as a server; Hostinger WAF 403s those
    // requests and ties up Node workers until the proxy returns 504/503.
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
