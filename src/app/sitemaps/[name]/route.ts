import { isEmpty } from "@/components/pages/lists";
import {
  getArticles,
  getAttractions,
  getBusinessIndex,
  getCounts,
  getEvents,
  getHoods,
  getJobs,
  getPages,
  getSchools,
  getZips,
  upcoming,
} from "@/lib/data";
import { SITE } from "@/lib/env";
export const revalidate = 3600;
type U = { p: string; m?: string; i?: string | null };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const src: Record<string, () => Promise<U[]>> = {
  pages: async () => {
    const p = (await getPages()).filter((x) => !x.noindex),
      e = await Promise.all(p.map((x) => isEmpty(x.template, x.config)));
    return [
      ...p.filter((_, i) => !e[i]).map((x) => ({ p: x.path, m: x.updated_at })),
      { p: "/brand/" },
      { p: "/newsletter/" },
      { p: "/advertise-with-us/" },
      { p: "/badge/" },
    ];
  },
  categories: async () =>
    (await getCounts())
      .filter((x) => x.n > 0)
      .flatMap((x) => [
        { p: x.path },
        ...Array.from({ length: Math.ceil(x.n / 24) - 1 }, (_, i) => ({ p: `${x.path}page/${i + 2}/` })),
      ]),
  businesses: async () =>
    (await getBusinessIndex())
      .slice(0, 50000)
      .map((x) => ({ p: `/business/${x.slug}/`, m: x.updated_at, i: x.cover_url })),
  places: async () => [
    ...(await getHoods()).map((x) => ({ p: `/neighborhoods/${x.slug}/`, m: x.updated_at })),
    ...(await getZips()).map((x) => ({ p: `/zip-codes/${x.slug}/`, m: x.updated_at })),
    ...(await withoutGuide()).map((x) => ({ p: `/attractions/${x.slug}/`, m: x.updated_at, i: x.image_url })),
  ],
  schools: async () => (await getSchools()).map((x) => ({ p: `/schools/${x.slug}/`, m: x.updated_at })),
  content: async () => [
    ...(await getArticles()).map((x) => ({ p: `/guides/${x.slug}/`, m: x.updated_at })),
    ...(await getEvents()).filter((x) => upcoming(x).length).map((x) => ({ p: `/events/${x.slug}/`, m: x.updated_at })),
    ...(await getJobs()).map((x) => ({ p: `/jobs/${x.slug}/`, m: x.posted_at })),
  ],
};
/** Some attractions have a page of their own under /things-to-do/. Google should see only that one. */
async function withoutGuide() {
  const own = new Set((await getPages()).map((p) => (p.config as { attraction?: string }).attraction));
  return (await getAttractions()).filter((x) => !own.has(x.slug));
}
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const f = src[(await params).name.replace(/\.xml$/, "")];
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${(await f()).map((u) => `<url><loc>${SITE}${u.p}</loc>${u.m ? `<lastmod>${u.m.slice(0, 10)}</lastmod>` : ""}${u.i ? `<image:image><image:loc>${esc(u.i.startsWith("http") ? u.i : SITE + u.i)}</image:loc></image:image>` : ""}</url>`).join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml" } },
  );
}
