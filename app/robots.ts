import { MetadataRoute } from "next";
import { APP_CONFIG } from "@/config/app";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/app/",
          "/auth/",
          "/api/",
          "/profile/",
          "/settings/",
          "/pen",
          "/new-story",
          "/edit-story/",
          "/library",
          "/notification",
          "/setup",
          "/ambassador/dashboard/",
          "/ambassador/report/",
          "/subscriptions/",
          "/offline/",
        ],
      },
    ],
    sitemap: `${APP_CONFIG.url}/sitemap.xml`,
    host: APP_CONFIG.url,
  };
}
