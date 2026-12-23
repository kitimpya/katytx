import type { Metadata } from "next";
import { SITE } from "./env";
/** The first title that Google shows in full (about 60 characters). The last one is the fallback. */
export const fit = (...options: (string | null | undefined | false)[]) => {
  const all = options.filter((x): x is string => Boolean(x));
  return all.find((x) => x.length <= 60) ?? all[all.length - 1];
};
/** Cuts a description at the end of a word, so the search result does not stop in the middle of one. */
export function clip(s: string, max = 158) {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const c = t.slice(0, max - 1),
    stop = c.lastIndexOf(". ");
  return stop > 90 ? c.slice(0, stop + 1) : `${c.slice(0, c.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}
/** Adds a sentence to a short description when both fit. */
export const pad = (s: string | null | undefined, more: string) => {
  const t = (s ?? "").trim();
  return !t ? more : t.length < 100 && t.length + more.length < 158 ? `${t.replace(/[.!]?$/, ".")} ${more}` : t;
};
export function meta(o: {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const image = o.image || "/images/share.png",
    description = o.description ? clip(o.description) : undefined;
  return {
    title: { absolute: o.title },
    description,
    alternates: { canonical: SITE + o.path },
    robots: o.noindex
      ? { index: false, follow: true }
      : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: {
      title: o.title,
      description,
      url: SITE + o.path,
      siteName: "Explore Katy TX",
      locale: "en_US",
      type: o.type ?? "website",
      images: [{ url: image.startsWith("http") ? image : SITE + image, alt: o.title }],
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
/** The page itself, tied to the website and its publisher. */
export const webPage = (o: {
  type?: "WebPage" | "CollectionPage" | "AboutPage" | "ContactPage";
  name: string;
  path: string;
  description?: string | null;
  modified?: string | null;
}) => ({
  "@type": o.type ?? "WebPage",
  "@id": `${abs(o.path)}#page`,
  url: abs(o.path),
  name: o.name,
  ...(o.description ? { description: o.description } : {}),
  ...(o.modified ? { dateModified: o.modified } : {}),
  inLanguage: "en-US",
  isPartOf: { "@id": `${SITE}/#website` },
  publisher: { "@id": `${SITE}/#organization` },
});
export const itemList = (items: { name: string; href: string }[]) => ({
  "@type": "ItemList",
  numberOfItems: items.length,
  itemListElement: items
    .slice(0, 50)
    .map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: abs(x.href) })),
});
