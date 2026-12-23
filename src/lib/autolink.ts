/**
 * Turns names of our own pages into links inside a text. No database and no server code here, so it is easy to test.
 * It follows Google's advice: real links, words that say what the page is, a few per page, each page once, never to itself.
 */
export type Target = {
  path: string;
  /** Words that link to the page. */
  phrases: string[];
  /** Proper names, such as Cinco Ranch, must match capital letters too. */
  name?: boolean;
};
export type LinkRules = {
  on: boolean;
  /** Most automatic links in the text of one page. */
  max: number;
  /** Extra words chosen by an administrator. */
  rules: { phrase: string; path: string }[];
  /** Words that must never become a link. */
  off: string[];
};
export const LINK_DEFAULTS: LinkRules = { on: true, max: 8, rules: [], off: [] };
export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const flat = (s: string) =>
    s
      .replace(/&amp;/g, "&")
      .replace(/[’']|&#39;|&rsquo;/g, "'")
      .replace(/\s+/g, " ")
      .trim(),
  rx = (s: string) =>
    flat(s)
      .replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&")
      .replace(/&/g, "(?:&amp;|&)")
      .replace(/'/g, "(?:['’]|&#39;|&rsquo;)")
      .replace(/ /g, "\\s+");
export type Linker = ReturnType<typeof makeLinker>;
/** Prepares the word list once. Earlier targets win when two pages share a phrase. */
export function makeLinker(targets: Target[], off: string[] = []) {
  const no = new Set(off.map((x) => flat(x).toLowerCase())),
    by = new Map<string, { path: string; exact: string | null }>();
  for (const t of targets)
    for (const p of t.phrases) {
      const k = flat(p).toLowerCase();
      if (k.length > 3 && !no.has(k) && !by.has(k)) by.set(k, { path: t.path, exact: t.name ? flat(p) : null });
    }
  const words = [...by.keys()].sort((a, b) => b.length - a.length),
    find = words.length
      ? new RegExp(`(?<![\\w\\-/.@#$])(?:${words.map(rx).join("|")})(?![\\w\\-/@]|\\.\\w)`, "gi")
      : null;
  /** One page: remembers what it linked, so several texts on the page share the limit. */
  return function page(self: string, max: number) {
    const used = new Set([self]);
    let left = max;
    const html = (src: string) => {
      if (!find) return src;
      const bits = src.split(/(<[^>]*>)/);
      for (const b of bits) {
        const h = b.match(/^<a\s[^>]*href="(\/[^"#?]*)/i)?.[1];
        if (h) used.add(h);
      }
      let closed = 0,
        out = "";
      for (const b of bits) {
        const tag = b.match(/^<(\/?)(a|h[1-6]|button|code|pre|script|style|summary)\b/i);
        if (tag) closed = Math.max(0, closed + (tag[1] ? -1 : 1));
        if (b.startsWith("<") || closed || left <= 0) {
          out += b;
          continue;
        }
        out += b.replace(find, (m: string, at: number, all: string) => {
          const hit = by.get(flat(m).toLowerCase());
          if (!hit || left <= 0 || used.has(hit.path)) return m;
          // "Cinco Ranch" inside "Cinco Ranch High School" is another name.
          if (hit.exact && (flat(m) !== hit.exact || /^\s+[A-Z][a-z]/.test(all.slice(at + m.length)))) return m;
          used.add(hit.path);
          left--;
          return `<a href="${esc(hit.path)}" data-auto="">${m}</a>`;
        });
      }
      return out;
    };
    return { html, text: (s: string) => html(esc(s)) };
  };
}
/** The next n items after this one, going around in a circle, so every item in a group gets the same number of links. */
export function ring<T>(list: T[], isSelf: (x: T) => boolean, n: number): T[] {
  const i = list.findIndex(isSelf);
  return (i < 0 ? list : [...list.slice(i + 1), ...list.slice(0, i)]).slice(0, n);
}
/** A steady choice for pages outside the group: the same page always gets the same items, and other pages get others. */
export function spread<T>(list: T[], key: string, n: number): T[] {
  if (!list.length) return [];
  let h = 7;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(h + i) % list.length]);
}
