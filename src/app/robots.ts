import type { MetadataRoute } from "next";
import { getServerEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const site = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const protectedPaths = ["/api/", "/admin/", "/en/admin/", "/ar/admin/"];
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: protectedPaths,
        other: {
          "Content-Signal": "search=yes, ai-train=no",
        },
      },
      {
        userAgent: ["OAI-SearchBot", "ChatGPT-User"],
        allow: "/",
        disallow: protectedPaths,
        other: {
          "Content-Signal": "search=yes, ai-train=no",
        },
      },
    ],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
