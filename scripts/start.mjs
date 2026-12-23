// Starts the live site: prepares the database when DATABASE_URL is set, runs the server, then builds every page ahead of time.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
const port = process.env.PORT || "3000",
  token = randomUUID(),
  { DATABASE_URL: _, ...env } = process.env;
let child;
for (const s of ["SIGTERM", "SIGINT"])
  process.on(s, () => {
    if (child) child.kill(s);
    process.exit(0);
  });
if (process.env.DATABASE_URL) {
  // Hosts expect an answer within a minute, and the first setup can take longer.
  const wait = createServer((_q, r) => {
    r.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    });
    r.end(
      '<!doctype html><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="10"><title>Explore Katy TX</title><p style="font:18px sans-serif;margin:20vh auto;max-width:28rem;padding:1rem">Explore Katy TX is getting ready. This page opens the site by itself in a minute or two.</p>',
    );
  });
  await new Promise((ok) => wait.listen(Number(port), "0.0.0.0", ok));
  console.log("Checking the database…");
  const code = await new Promise((ok) => {
    child = spawn("node", ["scripts/setup-database.mjs"], { stdio: "inherit" });
    child.on("exit", ok);
  });
  if (code) console.error("The database was not set up. The site starts anyway. Read the message above.");
  wait.closeAllConnections();
  await new Promise((ok) => wait.close(ok));
}
const cmd = existsSync("server.js")
  ? ["server.js"]
  : ["node_modules/next/dist/bin/next", "start", "-p", port, "-H", "0.0.0.0"];
child = spawn("node", cmd, { stdio: "inherit", env: { ...env, PORT: port, HOSTNAME: "0.0.0.0", START_TOKEN: token } });
child.on("exit", (c) => process.exit(c ?? 1));
for (let i = 0; i < 60; i++) {
  await new Promise((r) => setTimeout(r, 500));
  const r = await fetch(`http://127.0.0.1:${port}/api/refresh/`, {
    method: "POST",
    headers: { "x-start-token": token },
  }).catch(() => null);
  if (r?.ok) {
    console.log("The site is ready.");
    break;
  }
}
// Visitors should never wait for a page to be built. Build all of them now, and renew them each night
// just after midnight in Katy, so dates such as today's special hours are right.
const base = `http://127.0.0.1:${port}`,
  pause = (ms) => new Promise((r) => setTimeout(r, ms)),
  open = async (path) => {
    const r = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(60000) });
    return { text: await r.text(), cache: r.headers.get("x-nextjs-cache") };
  },
  addresses = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
async function buildPages() {
  const t = Date.now(),
    list = ["/", "/search/", "/login/"];
  for (const map of addresses((await open("/sitemap.xml")).text)) {
    let r = await open(map);
    // A stale list renews itself in the background. Read the new one.
    if (r.cache === "STALE") {
      await pause(3000);
      r = await open(map);
    }
    list.push(...addresses(r.text));
  }
  // Listings with few details are left out of the sitemap, but people still open them from the map.
  const points = JSON.parse((await open("/api/map/")).text);
  list.push(...points.map((x) => x.u).filter((u) => typeof u === "string" && u.startsWith("/")));
  const todo = [...new Set(list)],
    total = todo.length;
  let failed = 0;
  // Main pages first, three at a time. Single listings follow one by one, so visitors keep most of the server.
  const work = async (pages, rest) => {
    for (let p; (p = pages.shift());) {
      const r = await open(p).catch(() => void failed++);
      // A stale page answers at once and is rebuilt behind the scenes, so leave time for that.
      await pause(r?.cache === "STALE" ? 700 : rest);
    }
  };
  const one = todo.filter((p) => p.startsWith("/business/")),
    main = todo.filter((p) => !p.startsWith("/business/"));
  await Promise.all([1, 2, 3].map(() => work(main, 30)));
  console.log(`Main pages are ready (${Math.round((Date.now() - t) / 1000)} seconds).`);
  await work(one, 60);
  console.log(`${total - failed} pages are ready (${Math.round((Date.now() - t) / 1000)} seconds).`);
}
const katyDay = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", dateStyle: "short" }).format(new Date());
for (let day; ; await pause(5 * 60000)) {
  if (day === katyDay()) continue;
  day = katyDay();
  await buildPages().catch((e) => console.error("Pages could not be built ahead of time:", e.message));
}
