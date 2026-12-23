export type CoverGroup = { image: string; host: string; items: { slug: string; name: string }[] };
/** Google does not allow copies of its map pictures. Facebook and Instagram links stop working after a few days. */
export const blockedHost = (h: string) =>
  /(^|\.)(google|googleapis|googleusercontent|gstatic|ggpht)\.[a-z.]+$/.test(h)
    ? "google"
    : /(^|\.)(facebook\.com|fbcdn\.net|cdninstagram\.com|instagram\.com)$/.test(h)
      ? "social"
      : null;
const host = (u: string) => {
  try {
    const x = new URL(u);
    return x.protocol === "https:" ? x.hostname.toLowerCase() : "";
  } catch {
    return "";
  }
};
/** Sorts the rows of a business CSV into pictures we can store and rows we leave out. */
export function coverRows(rows: Record<string, string>[]) {
  const by = new Map<string, CoverGroup>(),
    out = { google: 0, social: 0, none: 0 };
  for (const r of rows) {
    const image = (r["Image URL"] ?? "").trim(),
      h = host(image),
      slug = /\/business\/([a-z0-9-]+)\/?$/.exec((r.Page ?? "").trim())?.[1];
    if (!h || !slug) {
      out.none++;
      continue;
    }
    const b = blockedHost(h);
    if (b) {
      out[b]++;
      continue;
    }
    // The page the picture came from is the better credit. A file server's name means nothing to a reader.
    const g = by.get(image) ?? {
      image,
      host: (host((r["Image source"] ?? "").trim()) || h).replace(/^www\./, ""),
      items: [],
    };
    g.items.push({ slug, name: r.Name ?? slug });
    by.set(image, g);
  }
  return { groups: [...by.values()], out };
}
