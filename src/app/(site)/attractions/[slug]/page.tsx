import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AttractionPage } from "@/components/pages/entities";
import { KIND_LABEL } from "@/components/site/icon";
import { getAttractions, getPages, getRedirect } from "@/lib/data";
import { fit, meta, pad } from "@/lib/seo";
export const revalidate = 3600;
export const generateStaticParams = async () => [] as { slug: string }[];
type P = { params: Promise<{ slug: string }> };
const find = async (s: string) => (await getAttractions()).find((x) => x.slug === s);
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await find((await params).slug),
    own = a && (await getPages()).find((p) => (p.config as { attraction?: string }).attraction === a.slug)?.path;
  return a
    ? meta({
        title:
          a.seo_title ??
          fit(
            `${a.name}, Katy, TX: Map & Visitor Info`,
            `${a.name}, Katy, TX: Map & Info`,
            `${a.name}, Katy, TX`,
            a.name,
          ),
        description:
          a.meta_description ??
          pad(
            a.summary ??
              `${a.name} is ${/^[aeiou]/i.test(KIND_LABEL[a.kinds[0]] ?? "attraction") ? "an" : "a"} ${KIND_LABEL[a.kinds[0]]?.toLowerCase() ?? "attraction"} in Katy, Texas${a.zip_code ? ` ${a.zip_code}` : ""}.`,
            `See the map, directions${a.phone ? ", phone number" : ""} and places nearby.`,
          ),
        path: own ?? `/attractions/${a.slug}/`,
        image: a.image_url,
      })
    : { title: "Not found", robots: { index: false } };
}
export default async function Page({ params }: P) {
  const s = (await params).slug,
    a = await find(s);
  if (!a) {
    const to = await getRedirect(`/attractions/${s}/`);
    if (to) permanentRedirect(to);
    notFound();
  }
  return <AttractionPage a={a} />;
}
