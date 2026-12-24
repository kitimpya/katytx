import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ArticlePage, EventPage, HoodPage, JobPage, SchoolPage, ZipPage } from "@/components/pages/entities";
import { isEmpty } from "@/components/pages/lists";
import { Template } from "@/components/pages/templates";
import { Faqs, Html, PageHead, Section, Sources, TileLink, Empty, type Crumb } from "@/components/site/bits";
import { LinkedFaqs, LinkedHtml, Related } from "@/components/site/related";
import { ring } from "@/lib/autolink";
import { catName, getLinkPages, relatedCats } from "@/lib/links";
import { Icon } from "@/components/site/icon";
import { ListingExplorer } from "@/components/site/listing-explorer";
import {
  getArticles,
  getCategory,
  getCounts,
  getEvents,
  getHoods,
  getJobs,
  getListings,
  getPage,
  getPages,
  getRedirect,
  getSchools,
  getZips,
  upcoming,
} from "@/lib/data";
import { duration } from "@/lib/format";
import { JsonLd, fit, itemList, meta, pad, webPage } from "@/lib/seo";
import type * as T from "@/lib/types";
import Link from "next/link";
export const revalidate = 3600;
type R =
  | { t: "page"; p: T.Page }
  | { t: "cat"; c: T.Category; page: number }
  | { t: "hood"; x: T.Hood }
  | { t: "zip"; x: T.Zip }
  | { t: "school"; x: T.School }
  | { t: "event"; x: T.EventRow }
  | { t: "guide"; x: T.Article }
  | { t: "job"; x: T.Job };
const SIZE = 24;
/** Pages with one job, where related links would only distract. */
const UTILITY = ["legal", "contact", "claim", "add-business", "submit-event", "report", "sitemap", "home"];
async function resolve(seg: string[]): Promise<R | null> {
  let page = 1;
  if (seg.length > 2 && seg.at(-2) === "page" && /^[1-9]\d{0,3}$/.test(seg.at(-1)!)) {
    page = Number(seg.at(-1));
    seg = seg.slice(0, -2);
    if (page === 1) return null;
  }
  const path = `/${seg.join("/")}/`;
  if (!/^\/([a-z0-9-]+\/)+$/.test(path)) return null;
  const c = await getCategory(path);
  if (c) return { t: "cat", c, page };
  if (page > 1) return null;
  const p = await getPage(path);
  if (p) return { t: "page", p };
  if (seg.length !== 2) return null;
  const [a, s] = seg,
    by = <X extends { slug: string }>(l: X[]) => l.find((x) => x.slug === s);
  if (a === "neighborhoods") {
    const x = by(await getHoods());
    return x ? { t: "hood", x } : null;
  }
  if (a === "zip-codes") {
    const x = by(await getZips());
    return x ? { t: "zip", x } : null;
  }
  if (a === "schools") {
    const x = by(await getSchools());
    return x ? { t: "school", x } : null;
  }
  if (a === "events") {
    const x = by(await getEvents());
    return x ? { t: "event", x } : null;
  }
  if (a === "guides") {
    const x = by(await getArticles());
    return x ? { t: "guide", x } : null;
  }
  if (a === "jobs") {
    const x = by(await getJobs());
    return x ? { t: "job", x } : null;
  }
  return null;
}
type Props = { params: Promise<{ path: string[] }> };
export async function generateStaticParams() {
  try {
    const [p, c, h, z] = await Promise.all([getPages(), getCounts(), getHoods(), getZips()]);
    return [
      ...p.filter((x) => !["/", "/contact/", "/add-business/"].includes(x.path)).map((x) => x.path),
      ...c.filter((x) => x.n).map((x) => x.path),
      ...h.map((x) => `/neighborhoods/${x.slug}/`),
      ...z.map((x) => `/zip-codes/${x.slug}/`),
    ].map((x) => ({ path: x.split("/").filter(Boolean) }));
  } catch {
    return [];
  }
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const seg = (await params).path,
    r = await resolve(seg);
  if (!r) return { title: "Page not found", robots: { index: false } };
  const path = `/${seg.join("/")}/`;
  switch (r.t) {
    case "page":
      return meta({
        title: r.p.seo_title ?? r.p.h1,
        description: r.p.meta_description,
        path,
        noindex: r.p.noindex || (await isEmpty(r.p.template, r.p.config)),
        image: r.p.image_url,
      });
    case "cat": {
      const n = (await getListings({ cat: r.c.slug, sect: r.c.section, lim: SIZE, off: (r.page - 1) * SIZE })).total;
      const nm = catName(r.c).replace("Katy, Texas", "Katy, TX"),
        pg = r.page > 1 ? ` (Page ${r.page})` : "";
      return meta({
        title: fit(
          r.c.seo_title && r.c.seo_title + pg,
          `${nm}: Addresses, Hours & Map${pg}`,
          `${nm}: Hours & Map${pg}`,
          nm + pg,
        ),
        description:
          (r.page > 1 ? `Page ${r.page}. ` : "") +
          (r.c.meta_description ??
            `${catName(r.c)}: ${n === 1 ? "one place" : `${n} places`} on a map, with addresses, phone numbers and opening hours where we have them.`),
        path,
        noindex: !n,
      });
    }
    case "hood":
      return meta({
        title:
          r.x.seo_title ??
          fit(`${r.x.name}, Katy, TX: Map, Schools & Neighborhood Guide`, `${r.x.name}, Katy, TX: Map & Schools`),
        description:
          r.x.meta_description ??
          pad(r.x.summary, `See ${r.x.name} on a map, with nearby schools, parks and businesses.`),
        path,
        image: r.x.image_url,
      });
    case "zip":
      return meta({
        title: r.x.seo_title ?? `${r.x.slug} ZIP Code: Katy, TX Map, County & Population`,
        description:
          r.x.meta_description ??
          `ZIP code ${r.x.slug} in Katy, Texas: map, county, population, schools, neighborhoods and local businesses.`,
        path,
      });
    case "school":
      return meta({
        title:
          r.x.seo_title ??
          fit(
            `${r.x.name}, Katy, TX: Address, Grades & Phone`,
            `${r.x.name}, Katy, TX: Address & Phone`,
            `${r.x.name}, Katy, TX`,
            r.x.name,
          ),
        description:
          r.x.meta_description ??
          pad(
            r.x.summary ?? `${r.x.name} is a school in Katy, Texas${r.x.zip_code ? ` ${r.x.zip_code}` : ""}.`,
            `See its address, map${r.x.phone ? ", phone number" : ""} and nearby schools.`,
          ),
        path,
      });
    case "event":
      return meta({
        title: r.x.seo_title ?? fit(`${r.x.title}: Date, Time & Location`, `${r.x.title}: Date & Time`, r.x.title),
        description: r.x.meta_description ?? pad(r.x.summary, "See the date, time, place and ticket details."),
        path,
        image: r.x.image_url,
        noindex: !upcoming(r.x, Date.now() - 90 * 864e5).length,
      });
    case "guide":
      return meta({
        title: r.x.seo_title ?? r.x.title,
        description: r.x.meta_description ?? r.x.excerpt,
        path,
        image: r.x.image_url,
        type: "article",
      });
    case "job":
      return meta({
        title:
          r.x.seo_title ?? fit(`${r.x.title} at ${r.x.employer_name}, Katy, TX`, `${r.x.title}, Katy, TX`, r.x.title),
        description:
          r.x.meta_description ??
          `${r.x.title} job at ${r.x.employer_name} in Katy, Texas. See pay, hours and how to apply.`,
        path,
      });
  }
}
export default async function Page({ params }: Props) {
  const seg = (await params).path,
    r = await resolve(seg),
    path = `/${seg.join("/")}/`;
  if (!r) {
    const to = await getRedirect(path);
    if (to) permanentRedirect(to);
    notFound();
  }
  if (r.t === "hood") return <HoodPage h={r.x} />;
  if (r.t === "zip") return <ZipPage z={r.x} />;
  if (r.t === "school") return <SchoolPage s={r.x} />;
  if (r.t === "event") return <EventPage e={r.x} />;
  if (r.t === "guide") return <ArticlePage a={r.x} />;
  if (r.t === "job") return <JobPage j={r.x} />;
  if (r.t === "cat") {
    const { c, page } = r,
      [d, counts, hoods, hub] = await Promise.all([
        getListings({ cat: c.slug, sect: c.section, lim: SIZE, off: (page - 1) * SIZE }),
        getCounts(),
        getHoods(),
        getPage(`/${c.path.split("/")[1]}/`),
      ]);
    if (page > 1 && !d.rows.length) notFound();
    const rel = relatedCats(counts, c, 8),
      h1 = catName(c);
    return (
      <>
        <JsonLd
          data={[
            webPage({
              type: "CollectionPage",
              name: page > 1 ? `${h1}, Page ${page}` : h1,
              path,
              description: c.summary,
            }),
            itemList(d.rows.map((b) => ({ name: b.name, href: `/business/${b.slug}/` }))),
          ]}
        />
        <PageHead
          crumbs={[
            ...(hub && hub.path !== c.path
              ? [{ label: hub.h1.replace(/ in Katy, Texas| in Katy/, ""), href: hub.path }]
              : []),
            { label: c.name.replace(" in Katy, Texas", ""), href: c.path },
          ]}
          h1={page > 1 ? `${h1}, Page ${page}` : h1}
          intro={
            page > 1
              ? null
              : (c.summary ??
                `${d.total} listing${d.total === 1 ? "" : "s"} in Greater Katy, with addresses, hours where known and a map.`)
          }
        />
        <div className="wrap pt-7">
          <ListingExplorer
            key={path}
            initial={d}
            base={{ cat: c.slug, sect: c.section }}
            path={c.path}
            page={page}
            hoods={hoods.map((h) => ({ slug: h.slug, name: h.name }))}
            empty={
              <Empty title="No listings here yet">
                We have not confirmed any businesses for this category. Know one?{" "}
                <Link href="/add-business/">Add it free</Link>.
              </Empty>
            }
          />
          {page === 1 && (
            <>
              <div className="mt-12">
                <LinkedHtml path={path} html={c.body_html} />
              </div>
              <LinkedFaqs path={path} items={c.faqs} />
            </>
          )}
          <Section title="Related categories">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {rel.map((x) => (
                <TileLink
                  key={x.path}
                  href={x.path}
                  icon={<Icon name={x.icon} />}
                  title={x.name.replace(" in Katy, Texas", "")}
                  sub={`${x.n} places`}
                />
              ))}
            </div>
          </Section>
          {page === 1 && <Related path={c.path} cat={c} skip={rel.map((x) => x.path)} />}
          <p className="mt-10 text-sm text-muted-foreground">
            Basic details come from OpenStreetMap contributors, Overture Maps and business owners. Hours can change, so
            call first.
          </p>
        </div>
      </>
    );
  }
  const p = r.p,
    parents: Crumb[] = [];
  for (let i = 1; i < seg.length; i++) {
    const q = await getPage(`/${seg.slice(0, i).join("/")}/`);
    if (q) parents.push({ label: q.h1.replace(/ in Katy, Texas| of Katy, Texas|, Texas$/, ""), href: q.path });
  }
  const k = p.config as { miles?: number; minutes?: number },
    sib =
      seg.length > 1
        ? ring(
            (await getLinkPages()).filter((x) => x.path.startsWith(`/${seg[0]}/`) && x.path !== `/${seg[0]}/`),
            (x) => x.path === p.path,
            8,
          )
        : [];
  return (
    <>
      <JsonLd
        data={webPage({
          type:
            p.path === "/about/"
              ? "AboutPage"
              : /hub|list|hoods|guides|events/.test(p.template)
                ? "CollectionPage"
                : "WebPage",
          name: p.h1,
          path: p.path,
          description: p.meta_description,
          modified: p.updated_at,
        })}
      />
      <PageHead crumbs={[...parents, { label: p.h1, href: p.path }]} h1={p.h1} intro={p.intro} />
      <div className="wrap pt-8">
        <Template p={p} />
        {p.body_html && (
          <div className={["article", "legal"].includes(p.template) ? "" : "mt-12"}>
            <LinkedHtml path={p.path} html={p.template === "legal" ? null : p.body_html} />
            {p.template === "legal" && <Html html={p.body_html} />}
          </div>
        )}
        {/* OpenStreetMap and Overture require this credit. It was moved here from the footer, so keep it. */}
        {p.path === "/about/" && (
          <Section title="Where our data comes from">
            <p className="max-w-[68ch] leading-7">
              Map and basic listing data ©{" "}
              <a className="text-primary underline" href="https://www.openstreetmap.org/copyright">
                OpenStreetMap contributors
              </a>
              , available under the Open Database License (ODbL). Some addresses, phone numbers and websites:{" "}
              <a className="text-primary underline" href="https://docs.overturemaps.org/attribution/">
                Overture Maps Foundation
              </a>
              . Boundaries and population: U.S. Census Bureau.
            </p>
          </Section>
        )}
        <LinkedFaqs
          path={p.path}
          items={p.faqs}
          vars={{ miles: String(k.miles ?? ""), time: k.minutes ? duration(k.minutes) : "" }}
        />
        {sib.length > 0 && p.template !== "legal" && (
          <Section title="Keep exploring">
            <ul className="flex flex-wrap gap-2">
              {sib.map((x) => (
                <li key={x.path}>
                  <Link className="chip" href={x.path}>
                    {x.h1.replace(/ in Katy, Texas|, Texas$/, "")}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {!UTILITY.includes(p.template) && <Related path={p.path} skip={sib.map((x) => x.path)} />}
        <Sources items={p.sources} checked={p.template === "legal" || !p.sources?.length ? null : p.last_verified} />
      </div>
    </>
  );
}
