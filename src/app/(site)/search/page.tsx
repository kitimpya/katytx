import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, TileLink } from "@/components/site/bits";
import { Icon } from "@/components/site/icon";
import { ListingExplorer } from "@/components/site/listing-explorer";
import { SearchBox } from "@/components/site/search-box";
import { LogSearch } from "@/components/site/log-search";
import { getCounts, getHoods, searchLive } from "@/lib/data";
import { publicDb } from "@/lib/supabase/public";
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams,
    s = (k: string) => (typeof p[k] === "string" ? (p[k] as string).trim().slice(0, 80) : "") || undefined,
    q = s("q"),
    zip = /^\d{5}$/.test(s("zip") ?? "") ? s("zip") : /^\d{5}$/.test(q ?? "") ? q : undefined,
    hood = s("hood"),
    term = zip === q ? undefined : q;
  const [d, hoods, sug, counts] = await Promise.all([
      searchLive({ q: term, zip, hood, lim: 24 }).catch(() => ({ total: 0, rows: [] })),
      getHoods(),
      q ? publicDb().rpc("suggest", { q, lim: 12 }) : { data: [] },
      getCounts(),
    ]),
    other = ((sug.data ?? []) as { type: string; label: string; sublabel: string; href: string }[])
      .filter((x) => x.type !== "business")
      .slice(0, 6);
  const start = { ...(term ? { q: term } : {}), ...(zip ? { zip } : {}), ...(hood ? { hood } : {}) };
  return (
    <>
      <PageHead
        crumbs={[{ label: "Search", href: "/search/" }]}
        h1={
          q
            ? `Results for “${q}”`
            : hood
              ? `Businesses in ${hoods.find((h) => h.slug === hood)?.name ?? "this area"}`
              : zip
                ? `Businesses in ${zip}`
                : "Search Katy"
        }
      >
        <div className="mt-5 max-w-2xl">
          <SearchBox key={q} defaultValue={q} autoFocus={!q} />
        </div>
      </PageHead>
      <div className="wrap pt-7">
        {other.length > 0 && (
          <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {other.map((o) => (
              <TileLink
                key={o.href}
                href={o.href}
                icon={
                  <Icon
                    name={
                      {
                        zip: "MapPin",
                        neighborhood: "House",
                        attraction: "FerrisWheel",
                        school: "GraduationCap",
                        event: "CalendarDays",
                        category: "Store",
                      }[o.type] ?? "Map"
                    }
                  />
                }
                title={o.label}
                sub={o.sublabel}
              />
            ))}
          </div>
        )}
        {q && <LogSearch q={q} />}
        <ListingExplorer
          key={JSON.stringify(start)}
          initial={d}
          base={{}}
          start={start}
          hoods={hoods.map((h) => ({ slug: h.slug, name: h.name }))}
          empty={
            <div className="panel p-6">
              <h2 className="text-lg font-bold">No businesses match</h2>
              <p className="mt-1">
                Check the spelling, try a shorter word, or pick a category. Missing a place?{" "}
                <Link className="font-semibold text-primary underline" href="/add-business/">
                  Suggest it
                </Link>
                .
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {counts
                  .filter((c) => c.featured && c.n)
                  .map((c) => (
                    <li key={c.path}>
                      <Link className="chip" href={c.path}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          }
        />
      </div>
    </>
  );
}
