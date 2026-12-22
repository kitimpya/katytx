import type { Metadata } from "next";
import { Suspense } from "react";
import { CardsWait } from "@/components/site/wait";
import { SearchView } from "@/components/site/search-view";
import { getCounts, getHoods } from "@/lib/data";
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };
export const revalidate = 3600;
/** The page itself is static. Results are fetched by the browser. */
export default async function Page() {
  const [hoods, counts] = await Promise.all([getHoods(), getCounts()]);
  return (
    <Suspense fallback={<CardsWait title="Search Katy" />}>
      <SearchView
        hoods={hoods.map((h) => ({ slug: h.slug, name: h.name }))}
        cats={counts.filter((c) => c.featured && c.n).map((c) => ({ name: c.name, path: c.path }))}
      />
    </Suspense>
  );
}
