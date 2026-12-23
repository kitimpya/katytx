// Browser test of the automatic internal links and their admin page. Run against a local build with sample accounts.
import { chromium } from "playwright-core";
const B = process.env.E2E_URL ?? "http://localhost:3000",
  API = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(API)) throw new Error("Run this only against a local database.");
let failed = 0;
const ok = (n, c, x = "") => {
  console.log(c ? "ok  " : "FAIL", n, c ? "" : x);
  if (!c) failed++;
};
const br = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" }),
  page = async () => (await br.newContext({ viewport: { width: 1360, height: 900 } })).newPage(),
  login = async (who) => {
    const p = await page();
    await p.goto(B + "/login/");
    await p.getByLabel("Email").first().fill(who);
    await p.getByLabel("Password", { exact: true }).fill("local-test-only-1");
    await p.locator("main form button[type=submit], form button:not([type=button])").last().click();
    await p.waitForURL((u) => !u.pathname.startsWith("/login"));
    return p;
  };
// Only administrators may use it
ok("visitors cannot read the report", (await fetch(B + "/api/admin/links/?step=0")).status === 403);
const v = await login("visitor@example.test");
ok("other accounts cannot read the report", (await v.request.get(B + "/api/admin/links/?step=0")).status() === 403);
// The check
const a = await login("admin@example.test"),
  errors = [];
a.on("pageerror", (e) => errors.push(e.message));
await a.goto(B + "/admin/links/");
if (process.env.SHOT) await a.screenshot({ path: process.env.SHOT + "/links-1.png", fullPage: true });
await a.getByRole("button", { name: "Check now" }).click();
await a.getByRole("button", { name: "Check again" }).waitFor({ timeout: 240000 });
const num = async (l) =>
  Number((await a.locator("dl > div", { hasText: l }).locator("dd").innerText()).replace(/\D/g, ""));
ok("reads the whole sitemap", (await num("Pages read")) > 900, await num("Pages read"));
ok("no broken links", (await num("Broken links")) === 0, await a.locator("main").innerText());
console.log("     pages with under 3 links:", await num("under 3 links"));
if (process.env.SHOT) await a.screenshot({ path: process.env.SHOT + "/links-2.png", fullPage: true });
// A word chosen by the administrator
const has = async (path, href) => (await (await fetch(B + path)).text()).includes(`<a href="${href}" data-auto="">`),
  save = async () => {
    await a.getByRole("button", { name: "Save", exact: true }).click();
    await a.waitForTimeout(2500);
  },
  soon = async (fn) => {
    for (let i = 0; i < 12; i++) {
      if (await fn()) return true;
      await new Promise((r) => setTimeout(r, 1000));
    }
    return false;
  };
await a.getByRole("button", { name: "Add a word" }).click();
await a.getByLabel("Word or phrase 1").fill("Missouri, Kansas and Texas Railroad");
await a.getByLabel("Page 1").fill("https://example.com/");
await save();
ok("refuses other websites", (await a.locator("body").innerText()).includes("needs a page of this site"));
await a.getByLabel("Page 1").fill("/things-to-do/museums/");
await a.getByLabel("Words that must never").fill("Cane Island");
await save();
const G = "/guides/how-katy-texas-got-its-name/";
ok("does not repeat a link the text already has", !(await has(G, "/things-to-do/museums/")));
ok("a blocked word is no longer a link", await soon(async () => !(await has(G, "/neighborhoods/cane-island/"))));
await a.getByLabel("Page 1").fill("/travel/");
await save();
ok("the new word becomes a link", await soon(() => has(G, "/travel/")));
await a.getByLabel("Link names of our pages").uncheck();
await save();
ok("can be turned off", await soon(async () => !(await has(G, "/travel/"))));
await a.getByLabel("Link names of our pages").check();
await a.getByRole("button", { name: "Remove" }).click();
await a.getByLabel("Words that must never").fill("");
await save();
ok("back to the start", await soon(() => has(G, "/neighborhoods/cane-island/")));
// Spanish joins the sentence again before translating
const s = await page();
await s.goto(B + "/utilities/water/?lang=es");
await s.waitForFunction(() => document.documentElement.lang === "es-US");
await s.waitForTimeout(800);
ok("Spanish text is whole", (await s.locator("a[data-auto]").count()) === 0);
if (process.env.SHOT)
  for (const [n, u, w] of [
    ["biz", "/business/best-buy/", 1360],
    ["cat", "/restaurants/pizza/", 1360],
    ["phone", "/schools/project-tyke/", 390],
  ]) {
    const q = await page();
    await q.setViewportSize({ width: w, height: 900 });
    await q.goto(B + u);
    await q.getByRole("heading", { name: "Related pages" }).scrollIntoViewIfNeeded();
    await q.waitForTimeout(700);
    await q.screenshot({ path: `${process.env.SHOT}/rel-${n}.png` });
  }
ok("no page errors", !errors.length, errors.join());
await br.close();
console.log(failed ? `${failed} failed` : "All link checks passed");
process.exit(failed ? 1 : 0);
