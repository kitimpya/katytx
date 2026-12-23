import type { MetadataRoute } from "next";
import { SITE } from "@/lib/env";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/", // The last lines are the same page with an extra address for each business or search. They have nothing to rank.
      disallow: [
        "/admin/",
        "/dashboard/",
        "/api/",
        "/auth/",
        "/login/?",
        "/register/?",
        "/report-a-problem/?",
        "/badge/?",
        "/search/?",
      ],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
