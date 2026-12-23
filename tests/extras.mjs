// Browser test of the brand page, Spanish, phone menu bar, map icons, newsletter and super administrator.
// A small local server plays the part of Resend, so no real email is sent. Start the site with:
//   GOOGLE_PLACES_KEY=test GOOGLE_EMBED_KEY=embed GOOGLE_PLACES_URL=http://localhost:4998 GOOGLE_PHOTOS_PER_MONTH=2 \
//   RESEND_API_URL=http://localhost:4999 RESEND_API_KEY=test NEWSLETTER_FROM="Test <t@example.test>" npm start
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
const B = process.env.E2E_URL ?? "http://localhost:3000",
  API = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(API)) throw new Error("Run this only against a local database.");
const root = createClient(API, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
let failed = 0;
const ok = (n, c, x = "") => {
  console.log(c ? "ok  " : "FAIL", n, c ? "" : x);
  if (!c) failed++;
};
const mail = [];
const server = createServer((q, r) => {
  let b = "";
  q.on("data", (d) => (b += d));
  q.on("end", () => {
    mail.push(...JSON.parse(b));
    r.setHeader("content-type", "application/json");
    r.end("{}");
  });
}).listen(4999);
// Plays the part of Google Places. The picture link has a new address each time, as Google's does.
const asked = [];
const google = createServer((q, r) => {
  let b = "";
  q.on("data", (d) => (b += d));
  q.on("end", () => {
    asked.push(q.url);
    const name = b && JSON.parse(b).textQuery;
    r.setHeader("content-type", "application/json");
    r.end(
      JSON.stringify(
        q.url === "/places:searchText"
          ? {
              places: [
                {
                  id: "PLACE1",
                  displayName: { text: /Little Pigs/.test(name) ? "3 Little Pigs Ramen Katy" : "Another Shop" },
                },
              ],
            }
          : q.url === "/places/PLACE1"
            ? {
                photos: [
                  {
                    name: "places/PLACE1/photos/PIC" + asked.length,
                    googleMapsUri: "https://www.google.com/maps/photo",
                    authorAttributions: [{ displayName: "Sample Visitor", uri: "//maps.google.com/maps/contrib/1" }],
                  },
                ],
              }
            : { photoUri: `https://lh3.googleusercontent.com/test-${asked.length}` },
      ),
    );
  });
}).listen(4998);
const br = await chromium.launch({
    executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
    args: ["--enable-unsafe-swiftshader"],
  }),
  errors = [],
  open = async (o = {}) => {
    const p = await (await br.newContext({ viewport: { width: 1360, height: 900 }, ...o })).newPage();
    p.on("pageerror", (e) => errors.push(p.url() + " " + e.message.slice(0, 200)));
    return p;
  };
// Brand
const p = await open();
await p.goto(B + "/brand/");
const files = await p.locator("main a[download]").evaluateAll((a) => a.map((x) => x.href));
const bad = [];
for (const f of files) if (!(await p.request.get(f)).ok()) bad.push(f);
ok("brand files download", files.length === 15 && !bad.length, `${files.length} ${bad}`);
const pins = await p.locator("img[src^='/map-icons/']").evaluateAll((a) => a.map((x) => x.src));
for (const f of pins) if (!(await p.request.get(f)).ok()) bad.push(f);
ok("every category has a map icon", pins.length === 90 && !bad.length, `${pins.length} ${bad}`);
ok("brand is in the footer", await p.locator("footer a[href='/brand/']").isVisible());
// Pages load before the click
{
  const g = await open({ viewport: { width: 1360, height: 900 } }),
    seen = [];
  g.on("request", (r) => r.url().includes("_rsc=") && seen.push(new URL(r.url()).pathname));
  await g.goto(B + "/privacy-policy/");
  await g.waitForTimeout(2500);
  ok("footer pages wait until they are pointed at", !seen.includes("/jobs/"));
  await g.locator("footer a[href='/jobs/']").hover();
  await g.waitForTimeout(1200);
  ok("pointing at a link loads its page", seen.includes("/jobs/"), seen.join());
  await g.locator("footer a[href='/jobs/']").click();
  const t = Date.now();
  await g.waitForURL(/\/jobs\/$/);
  ok("a loaded page opens at once", Date.now() - t < 400, `${Date.now() - t} ms`);
  await g.close();
}
// Live Google photos
{
  const view = async (slug) => {
    const g = await br.newPage();
    await g.route("https://lh3.googleusercontent.com/**", (x) =>
      x.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="4"/>',
      }),
    );
    await g.route("https://www.google.com/**", (x) => x.fulfill({ contentType: "text/html", body: "map" }));
    const got = g.waitForResponse(/api\/place-photo/);
    await g.goto(`${B}/business/${slug}/`);
    await got;
    await g.waitForTimeout(700);
    const o = await g.evaluate(() => ({
      src: document.querySelector("main figure img")?.src,
      text: document.querySelector("main figure")?.innerText ?? "",
      map: document.querySelector("main iframe")?.src,
      ours: document.querySelectorAll(".maplibregl-map").length,
    }));
    await g.close();
    return o;
  };
  const one = await view("3-little-pigs-ramen"),
    two = await view("3-little-pigs-ramen"),
    other = await view("1463-auto-repair-llc"),
    three = await view("3-little-pigs-ramen");
  ok(
    "Google photo with its credit",
    /Sample Visitor/.test(one.text) && /Google Maps/.test(one.text),
    JSON.stringify(one),
  );
  ok("Google map takes the place of ours", /embed\/v1\/place\?key=embed/.test(one.map ?? "") && one.ours === 0);
  ok("photo link is fresh each time", one.src && two.src && one.src !== two.src);
  ok("the name is looked up once", asked.filter((x) => x === "/places:searchText").length === 2, asked.join());
  ok("another business's photo is not used", !other.src && !other.map);
  ok("stops at the monthly limit", !three.src, JSON.stringify(three));
  const { data: kept } = await root.from("business_places").select("*");
  ok("only the place ID is kept", kept.length === 2 && !JSON.stringify(kept).includes("googleusercontent"));
  const anon = await fetch(`${API}/rest/v1/rpc/google_use`, {
    method: "POST",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, "content-type": "application/json" },
    body: '{"k":"photo","cap":9}',
  });
  ok("visitors cannot touch the counter", anon.status >= 400, String(anon.status));
}
// Spanish
await p.goto(B + "/");
await p.locator("header").getByRole("button", { name: "Ver en español" }).click();
await p.getByRole("heading", { name: "Explora Katy, Texas" }).waitFor({ timeout: 8000 });
ok("header switches to Spanish", (await p.innerText("header nav[aria-label=Principal]")).includes("Qué hacer"));
ok("page language is Spanish", (await p.getAttribute("html", "lang")) === "es-US");
ok("footer is in Spanish", (await p.innerText("footer")).includes("Política de privacidad"));
await p.locator("header nav[aria-label=Principal]").getByRole("link", { name: "Más", exact: true }).hover();
await p.locator("header nav[aria-label=Principal] a[href='/map/']:visible").first().click();
await p.waitForURL(/\/map\/$/);
await p.waitForTimeout(1500);
ok("Spanish stays on the next page", (await p.innerText("h1")) === "Mapa de Katy, Texas", await p.innerText("h1"));
await p.goto(B + "/restaurants/mexican/");
await p.waitForTimeout(1500);
ok("listing names stay as written", (await p.innerText("main")).includes("Abuelo's"));
await p.locator("footer").getByRole("button", { name: "View in English" }).click();
await p.waitForTimeout(2500);
ok("footer switches back to English", (await p.innerText("h1")).includes("in Katy, Texas"), await p.innerText("h1"));
const link = await open();
await link.goto(B + "/?lang=es");
await link.waitForTimeout(1500);
ok("a ?lang=es link opens in Spanish", (await link.innerText("h1")) === "Explora Katy, Texas");
// Phone menu bar
const m = await open({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
await m.goto(B + "/");
const bar = m.getByRole("navigation", { name: "Bottom bar" }),
  shown = async () => (await bar.boundingBox()).y < 795;
ok("bar shows at the top", await shown());
const by = async (y) => {
  await m.evaluate((y) => window.scrollBy({ top: y, behavior: "instant" }), y);
  await m.waitForTimeout(600);
};
await by(900);
ok("bar hides when scrolling down", !(await shown()));
await by(-60);
ok("bar returns when scrolling up", await shown());
await bar.getByRole("link", { name: "Map" }).click();
await m.waitForURL(/\/map\/$/);
await m.waitForTimeout(500);
ok(
  "bar marks the current page",
  (await bar.getByRole("link", { name: "Map" }).getAttribute("aria-current")) === "page",
);
// Newsletter
const n = await open(),
  who = `reader-${Date.now()}@example.test`;
await n.goto(B + "/newsletter/");
await n.waitForTimeout(1500);
const form = n.locator("main form").first();
await form.getByLabel("Email address").fill("nope");
await form.getByRole("button").click();
await n.getByText("Enter a valid email address.").waitFor();
await form.getByLabel("Email address").fill(who.toUpperCase());
await form.getByRole("button").click();
await n.getByText("Check your email and open our link to finish.").waitFor();
const sub = async () => (await root.from("newsletter_subscribers").select("*").eq("email", who).single()).data;
ok("sign-up waits for confirmation", (await sub()).status === "pending");
ok("confirmation email goes out", mail.length === 1 && mail[0].to[0] === who);
const url = mail[0].html.match(/href="([^"]*newsletter\/confirm[^"]*)"/)[1].replace(/^https?:\/\/[^/]+/, B);
await n.goto(url);
ok("opening the link alone does not confirm", (await sub()).status === "pending");
await n.getByRole("button", { name: "Confirm subscription" }).click();
await n.getByText("You are subscribed.").waitFor();
ok("button confirms", (await sub()).status === "confirmed");
const a = await open();
await a.goto(B + "/login/");
await a.fill("#email", "admin@example.test");
await a.fill("#password", "local-test-only-1");
await a.click("button:has-text('Sign in')");
await a.waitForURL(/dashboard/);
await a.goto(B + "/admin/newsletter/");
await a.getByRole("button", { name: "Write a newsletter" }).click();
await a.getByLabel("Subject").fill("Test issue");
await a.locator("[contenteditable=true]").click();
await a.keyboard.type("This weekend in Katy there is a test of the newsletter.");
await a.getByRole("button", { name: "Save newsletter" }).click();
await a.getByText("Draft from").waitFor();
const send = async () => {
  await a.getByRole("button", { name: "Send", exact: true }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Send", exact: true }).click();
};
await send();
await a.getByText("Add your postal address below first.").first().waitFor();
ok("sending needs a postal address", mail.length === 1);
await a.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
await a.getByLabel("Postal address").fill("Test address, Katy, TX 77449");
await a.getByRole("button", { name: "Save address" }).click();
await a.getByText("Address saved").waitFor();
await a.waitForTimeout(800);
await a.reload();
await send();
await a.getByText(/Sent to 1 people/).waitFor();
const got = mail.slice(1).filter((x) => x.subject === "Test issue");
ok("one email for each confirmed reader", got.length === 1 && got[0].to[0] === who);
ok(
  "email has the address and an unsubscribe link",
  /Test address/.test(got[0].html) && /List-Unsubscribe/.test(JSON.stringify(got[0].headers)),
);
const off = got[0].headers["List-Unsubscribe"].slice(1, -1).replace(/^https?:\/\/[^/]+/, B);
await n.request.get(off);
ok("a scanner opening the link does not unsubscribe", (await sub()).status === "confirmed");
await n.request.post(off);
ok("one-click unsubscribe works", (await sub()).status === "unsubscribed");
await root.from("newsletter_subscribers").delete().eq("email", who);
// Homepage tiles and the review setting
await a.goto(B + "/admin/settings/");
await a.waitForTimeout(800);
await a.getByLabel("Name of tile 1", { exact: true }).fill("Find a ZIP");
await a.getByRole("button", { name: "Remove Katy Map" }).click();
await a.getByRole("button", { name: "Save homepage" }).click();
await a.getByText("Saved").first().waitFor();
await a.waitForTimeout(500);
await a.goto(B + "/");
const tiles = await a.locator("section[aria-label='Popular categories'] li").allInnerTexts();
ok("tiles can be changed", tiles.length === 11 && tiles[0].trim() === "Find a ZIP", tiles.join());
await a.goto(B + "/admin/settings/");
await a.waitForTimeout(800);
ok("review approval is on by default", await a.getByLabel("New reviews wait for my approval").isChecked());
await a.getByRole("button", { name: "Use the original 12" }).click();
await a.getByRole("button", { name: "Save homepage" }).click();
await a.getByText("Saved").first().waitFor();
// Search page
await n.goto(B + "/search/?q=tacos");
await n.getByRole("heading", { name: "Results for" }).waitFor();
await n.locator("main .panel a[href^='/business/']").first().waitFor();
ok("static search page shows results", true);
// Super administrator by email address
const db = new pg.Client({ connectionString: "postgresql://postgres:postgres@127.0.0.1:54322/postgres" }),
  boss = `boss-${Date.now()}@example.test`;
await db.connect();
await db.query("insert into private.super_admin_emails values ($1)", [boss]);
const make = async (email, confirm) =>
    (await root.auth.admin.createUser({ email, password: "local-test-only-1", email_confirm: confirm })).data.user.id,
  roles = async (id) =>
    (await root.from("user_roles").select("role").eq("user_id", id)).data
      .map((x) => x.role)
      .sort()
      .join();
const id = await make(boss, false);
ok("no rights before the email is confirmed", (await roles(id)) === "visitor", await roles(id));
await root.auth.admin.updateUserById(id, { email_confirm: true });
ok("confirmed address becomes super administrator", (await roles(id)) === "admin,super_admin,visitor", await roles(id));
await root.auth.admin.deleteUser(id);
await db.query("delete from private.super_admin_emails where email = $1", [boss]);
await db.end();
ok("no page errors", !errors.length, errors.join("\n"));
await br.close();
server.close();
google.close();
console.log(failed ? `${failed} failed` : "All extra checks passed");
process.exit(failed ? 1 : 0);
