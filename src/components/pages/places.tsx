import { Empty, Section } from "@/components/site/bits";
import { ListingCard } from "@/components/site/cards";
import { MapView } from "@/components/site/map-view";
import { getListings } from "@/lib/data";
import { JsonLd, itemList } from "@/lib/seo";
import type { Listing } from "@/lib/types";
import Link from "next/link";
export type PlaceGroup = { h: string; note?: string; slugs: string[] };
type Q = { cat: string; sect: string; zip?: string };
export const placesFor = async ({ cat, sect, zip }: Q) =>
  (await getListings({ cat, sect, lim: 100, ...(zip ? { zip } : {}) })).rows;
const Grid = ({ rows }: { rows: Listing[] }) => (
  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    {rows.map((b) => (
      <ListingCard key={b.id} b={b} />
    ))}
  </div>
);
const OnMap = ({ rows }: { rows: Listing[] }) => (
  <Section title="On the map">
    <MapView
      points={rows
        .filter((b) => b.latitude)
        .map((b) => ({
          n: b.name,
          u: `/business/${b.slug}/`,
          y: b.latitude!,
          x: b.longitude!,
          a: b.address,
          i: b.category_icon,
        }))}
    />
  </Section>
);
/** One category in one ZIP code. */
export async function Places(q: Q) {
  const rows = await placesFor(q);
  if (!rows.length)
    return (
      <Empty title="Nothing listed here yet">
        Know a place that belongs here? <Link href="/add-business/">Add it free</Link>.
      </Empty>
    );
  return (
    <>
      <JsonLd data={itemList(rows.map((b) => ({ name: b.name, href: `/business/${b.slug}/` })))} />
      <h2 className="sr-only">Places</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        {rows.length} {rows.length === 1 ? "place" : "places"}
      </p>
      <Grid rows={rows} />
      <OnMap rows={rows} />
    </>
  );
}
/** Listings of one category under headings, such as car dealers by brand. A listing that has gone is left out. */
export async function PlaceGroups({ groups, ...q }: Q & { groups: PlaceGroup[] }) {
  const all = await placesFor(q),
    g = groups
      .map((x) => ({ ...x, rows: x.slugs.map((s) => all.find((b) => b.slug === s)).filter((b) => b != null) }))
      .filter((x) => x.rows.length),
    rows = g.flatMap((x) => x.rows);
  return (
    <>
      <JsonLd data={itemList(rows.map((b) => ({ name: b.name, href: `/business/${b.slug}/` })))} />
      <div className="space-y-9">
        {g.map((x) => (
          <section key={x.h}>
            <h2 className="text-2xl font-bold">{x.h}</h2>
            {x.note && <p className="mt-1">{x.note}</p>}
            <div className="mt-4">
              <Grid rows={x.rows} />
            </div>
          </section>
        ))}
      </div>
      <OnMap rows={rows} />
    </>
  );
}
