import { SITE } from "@/lib/env";
export const revalidate = 3600;
export function GET() {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["pages", "categories", "businesses", "places", "schools", "content"].map((n) => `<sitemap><loc>${SITE}/sitemaps/${n}.xml</loc></sitemap>`).join("")}</sitemapindex>`,
    { headers: { "Content-Type": "application/xml" } },
  );
}
