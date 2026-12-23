/** Words that do not say where a link goes. */
const VAGUE =
  /^(click here|here|read more|more|learn more|see all|view all|see more|view more|details|view|link|this page)$/i;
const plain = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
/** The links in the main part of a page. The menu and footer are left out because every page has them. */
export function readLinks(html: string, self: string) {
  const h = html.replace(/<script[\s\S]*?<\/script>/g, ""),
    main = h.match(/<main[\s\S]*<\/main>/)?.[0] ?? h,
    out = new Set<string>(),
    vague: string[] = [];
  let auto = 0;
  for (const m of main.matchAll(/<a\s([^>]*)>([\s\S]*?)<\/a>/g)) {
    const to = m[1].match(/href="(\/[^"#?]*)/)?.[1];
    if (
      !to ||
      to.startsWith("//") ||
      /^\/(api|_next|admin|dashboard|login|register|auth|images|badges|brand\/)/.test(to)
    )
      continue;
    if (/data-auto/.test(m[1])) auto++;
    const t = plain(m[2]);
    if (VAGUE.test(t)) vague.push(t);
    if (to !== self) out.add(to);
  }
  return { title: plain(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ""), out: [...out], auto, vague };
}
