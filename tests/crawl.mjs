// Follows every internal link on the public site and checks the basics on each page.
const BASE = process.env.E2E_URL ?? "http://localhost:3000",
  SITE = process.env.NEXT_PUBLIC_SITE_URL ?? BASE,
  seen = new Map([["/", "start"]]),
  queue = ["/"],
  bad = [],
  titles = new Map(),
  descs = new Map();
let n = 0;
for (const s of ["pages", "categories", "businesses", "places", "schools", "content"])
  for (const m of (await (await fetch(`${BASE}/sitemaps/${s}.xml`)).text()).matchAll(/<loc>(.*?)<\/loc>/g)) {
    const p = new URL(m[1]).pathname;
    if (!seen.has(p)) {
      seen.set(p, "sitemap " + s);
      queue.push(p);
    }
  }
const map = new Set(seen.keys());
async function visit(p) {
  const r = await fetch(BASE + p, { redirect: "manual" }),
    h = await r.text();
  n++;
  if (r.status !== 200) return bad.push(`${r.status} ${p} (from ${seen.get(p)})`);
  if (!r.headers.get("content-type")?.startsWith("text/html")) return;
  const T = h.match(/<title>(.*?)<\/title>/)?.[1],
    noindex = /name="robots" content="noindex/.test(h),
    C = h.match(/rel="canonical" href="(.*?)"/)?.[1],
    H = (h.match(/<h1[\s>]/g) ?? []).length,
    D = h.match(/name="description" content="(.*?)"/)?.[1];
  if (H !== 1) bad.push(`${H} h1 on ${p}`);
  const L = [...h.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  for (let i = L.indexOf(1) + 1; i < L.length; i++)
    if (L[i] > L[i - 1] + 1) {
      bad.push(`heading jumps h${L[i - 1]} to h${L[i]} on ${p}`);
      break;
    }
  const len = (s) => s.replace(/&[a-z#0-9]+;/gi, "x").length;
  if (!noindex && T && len(T) > 70) bad.push(`title ${len(T)} characters on ${p}: ${T}`);
  if (!noindex && D && (len(D) > 160 || len(D) < 70)) bad.push(`description ${len(D)} characters on ${p}: ${D}`);
  if (!noindex && !h.includes("application/ld+json")) bad.push(`no structured data ${p}`);
  if (!T) bad.push(`no title ${p}`);
  if (!noindex) {
    if (!C) bad.push(`no canonical ${p}`);
    else if (
      new URL(C).pathname !== p &&
      !(p.startsWith("/attractions/") && new URL(C).pathname.startsWith("/things-to-do/"))
    )
      bad.push(`canonical ${C} on ${p}`);
    if (titles.has(T)) bad.push(`same title: ${p} and ${titles.get(T)} (${T})`);
    titles.set(T, p);
    if (!D) bad.push(`no description ${p}`);
    else {
      if (descs.has(D)) bad.push(`same description: ${p} and ${descs.get(D)}`);
      descs.set(D, p);
    }
  } else if (map.has(p)) bad.push(`noindex page in sitemap ${p}`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs))
    try {
      JSON.parse(m[1]);
    } catch {
      bad.push(`bad JSON-LD ${p}`);
    }
  if (/<img(?![^>]*\balt=)/.test(h)) bad.push(`image without alt ${p}`);
  for (const m of h.matchAll(/<a[^>]*?href="(\/[^"#?]*)/g)) {
    const u = m[1];
    if (/^\/(api|_next|badges|admin|dashboard|login|register|images|brand\/explore|map-icons)/.test(u)) continue;
    if (!u.endsWith("/")) bad.push(`no trailing slash ${u} on ${p}`);
    if (!seen.has(u)) {
      seen.set(u, p);
      queue.push(u);
    }
  }
}
while (queue.length)
  await Promise.all(queue.splice(0, 12).map((p) => visit(p).catch((e) => bad.push(`${p} ${e.message}`))));
console.log(`${n} pages checked, ${bad.length} problems`);
console.log([...new Set(bad)].slice(0, 60).join("\n"));
void SITE;
process.exit(bad.length ? 1 : 0);
