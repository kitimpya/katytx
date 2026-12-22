import type { Metadata } from "next";
import { SITE } from "./env";
export function meta(o: {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const image = o.image || "/images/og-default.jpg",
    description = o.description?.slice(0, 300) || undefined;
  return {
    title: { absolute: o.title },
    description,
    alternates: { canonical: SITE + o.path },
    robots: o.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: o.title,
      description,
      url: SITE + o.path,
      siteName: "Explore Katy TX",
      locale: "en_US",
      type: o.type ?? "website",
      images: [{ url: image.startsWith("http") ? image : SITE + image }],
    },
    twitter: { card: "summary_large_image" },
  };
}
export const abs = (p: string) => (p.startsWith("http") ? p : SITE + p);
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(
          Array.isArray(data)
            ? { "@context": "https://schema.org", "@graph": data }
            : { "@context": "https://schema.org", ...data },
        ).replace(/</g, "\\u003c"),
      }}
    />
  );
}
export const itemList = (items: { name: string; href: string }[]) => ({
  "@type": "ItemList",
  numberOfItems: items.length,
  itemListElement: items
    .slice(0, 50)
    .map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: abs(x.href) })),
});
