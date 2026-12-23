import { getMe } from "@/lib/auth";
import { readLinks } from "@/lib/read-links";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HOME = `http://127.0.0.1:${process.env.PORT || 3000}`,
  MAPS = ["pages", "categories", "businesses", "places", "schools", "content"],
  SIZE = 40,
  PATH = /^\/(?:[a-z0-9-]+\/)*$/;
const get = (p: string) => fetch(HOME + p, { redirect: "manual", signal: AbortSignal.timeout(20000) });
/** Five at a time, so visitors do not notice the check. */
async function each<A, B>(list: A[], fn: (a: A) => Promise<B>) {
  const out: B[] = [];
  for (let i = 0; i < list.length; i += 5) out.push(...(await Promise.all(list.slice(i, i + 5).map(fn))));
  return out;
}
/**
 * Reads the finished pages of this site and reports the links on them, 40 pages per call.
 * ?step=0 and up reads pages from the sitemap. A POST with a list of addresses says which ones do not open.
 */
async function allowed() {
  const me = await getMe();
  return Boolean(me?.roles.includes("admin") && (!me.mfa || me.aal === "aal2"));
}
const no = () => Response.json({ error: "Administrator access required" }, { status: 403 });
export async function GET(req: Request) {
  if (!(await allowed())) return no();
  const step = Math.max(0, Number(new URL(req.url).searchParams.get("step")) || 0),
    all = [
      ...new Set(
        (
          await each(MAPS, async (m) =>
            [...(await (await get(`/sitemaps/${m}.xml`)).text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
              (x) => new URL(x[1]).pathname,
            ),
          )
        ).flat(),
      ),
    ].filter((p) => PATH.test(p)),
    pages = await each(all.slice(step * SIZE, (step + 1) * SIZE), async (path) => {
      const r = await get(path).catch(() => null);
      return r?.ok
        ? { path, ...readLinks(await r.text(), path) }
        : { path, title: "", out: [], auto: 0, vague: [], failed: true };
    });
  return Response.json({ total: all.length, steps: Math.ceil(all.length / SIZE), pages });
}
export async function POST(req: Request) {
  if (!(await allowed())) return no();
  const from = req.headers.get("sec-fetch-site");
  if (from && !["same-origin", "none"].includes(from)) return Response.json({ error: "Blocked" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as unknown;
  if (!Array.isArray(b) || b.length > 60 || !b.every((p) => typeof p === "string" && PATH.test(p)))
    return Response.json({ error: "Send up to 60 page addresses." }, { status: 400 });
  const r = await each(b as string[], async (p) => {
    const x = await get(p).catch(() => null);
    await x?.body?.cancel();
    return { p, status: x?.status ?? 0 };
  });
  return Response.json({ bad: r.filter((x) => x.status !== 200) });
}
