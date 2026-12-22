import type { MetadataRoute } from "next";
import { SITE } from "@/lib/env";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/dashboard/", "/api/", "/auth/"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
