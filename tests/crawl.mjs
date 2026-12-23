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
  if (!T) bad.push(`no title ${p}`);
  if (!noindex) {
    if (!C) bad.push(`no canonical ${p}`);
    else if (new URL(C).pathname !== p) bad.push(`canonical ${C} on ${p}`);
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
    if (/^\/(api|_next|admin|dashboard|login|register|images|brand\/explore|map-icons)/.test(u)) continue;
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
