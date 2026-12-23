// Browser test of the main workflows. Start the local stack and "npm run build && npm start" first, then: npm run test:e2e
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
const BASE = process.env.E2E_URL ?? "http://localhost:3000",
  root = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  });
if (!/127\.0\.0\.1|localhost/.test(process.env.NEXT_PUBLIC_SUPABASE_URL))
  throw new Error("Run this only against a local database.");
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
  browser = await chromium.launch({
    executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
let pass = 0;
const fails = [],
  problems = [];
const ok = (n, c, x = "") => {
  if (c) {
    pass++;
  } else {
    fails.push(`${n} ${x}`);
    console.log("FAIL", n, x);
  }
};
const open = async () => {
  const c = await browser.newContext({ userAgent: UA, viewport: { width: 1360, height: 900 } }),
    p = await c.newPage();
  p.on("pageerror", (e) => problems.push(`${p.url()} ${e.message.slice(0, 200)}`));
  p.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|openfreemap|WebGL/.test(m.text()))
      problems.push(`${p.url()} ${m.text().slice(0, 250)}`);
  });
  p.on("response", (r) => {
    if (r.status() >= 500) problems.push(`${r.status()} ${r.url()}`);
  });
  return p;
};
const go = (p, u) => p.goto(BASE + u, { waitUntil: "load" }),
  login = async (p, e) => {
    await go(p, "/login/");
    await p.fill("#email", `${e}@example.test`);
    await p.fill("#password", "local-test-only-1");
    await p.click("button:has-text('Sign in')");
    await p.waitForURL(/dashboard/);
  },
  toast = (p, t) =>
    p
      .getByText(t, { exact: false })
      .filter({ visible: true })
      .last()
      .waitFor({ timeout: 15000 })
      .then(
        () => true,
        () => false,
      ),
  saved = (p, t = "Saved") =>
    p
      .locator("[data-sonner-toast]", { hasText: t })
      .first()
      .waitFor({ timeout: 15000 })
      .then(
        () => true,
        () => false,
      ),
  confirm = (p, n) => p.getByRole("dialog").getByRole("button", { name: n }).click();
const step = async (n, f) => {
  try {
    await f();
  } catch (e) {
    ok(n, false, e.message.split("\n").slice(0, 3).join(" "));
  }
};
await root
  .from("businesses")
  .delete()
  .in("slug", ["e2e-plumbing", "e2e-plumbing-co", "visitor-bakery-e2e", "csv-one-e2e", "csv-two-e2e"]);
await root.from("events").delete().like("slug", "e2e-%");
await root.schema("public").from("reviews").delete().eq("body", "E2E review: good tacos and quick service.");

await step("guards", async () => {
  const p = await open();
  await go(p, "/admin/");
  ok("guest is sent to sign in", p.url().includes("/login/"));
  await login(p, "visitor");
  await go(p, "/admin/");
  ok("visitor cannot open admin", p.url().includes("/dashboard/"));
  const r = await p.request.get(BASE + "/api/admin/export/?entity=businesses");
  ok("visitor cannot export", r.status() === 403);
  const i = await p.request.post(BASE + "/api/admin/import/", { data: { step: "start" } });
  const cv = await p.request.post(BASE + "/api/admin/covers/", { data: {} });
  ok("visitors cannot store covers", cv.status() === 403);
  ok("visitor cannot import", i.status() === 403);
  await p.context().close();
});
await step("register", async () => {
  const p = await open(),
    e = `new${Date.now()}@example.test`;
  await go(p, "/register/");
  await p.fill("#name", "New Person");
  await p.fill("#email", e);
  await p.fill("#password", "short");
  await p.click("button:has-text('Create account')");
  ok("weak password refused", await toast(p, "Use at least 10"));
  await p.fill("#name", "New Person");
  await p.fill("#email", e);
  await p.fill("#password", "long-enough-pass-1");
  await p.click("button:has-text('Create account')");
  ok(
    "registration accepted",
    await Promise.race([toast(p, "Check your email"), p.waitForURL(/dashboard/).then(() => true)]),
  );
  await p.context().close();
});
await step("search", async () => {
  const p = await open();
  await go(p, "/");
  await p.locator("main input[name=q]").pressSequentially("typhoo", { delay: 40 });
  await p.getByRole("option").first().waitFor();
  ok("suggestions appear", (await p.getByRole("option").first().innerText()).includes("Typhoon"));
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await p.waitForURL(/typhoon/);
  ok("suggestion opens", true);
  await go(p, "/search/?q=zzqqxx");
  ok("no-results help", await toast(p, "No businesses match"));
  await go(p, "/restaurants/mexican/");
  await p.getByRole("button", { name: "Filters" }).click();
  await p.getByLabel("ZIP code").selectOption("77494");
  await p.waitForFunction(
    () => /\d+ result/.test(document.body.innerText) && !document.body.innerText.includes("33 results"),
  );
  ok("ZIP filter narrows results", true);
  await p.getByRole("button", { name: "Open now" }).click();
  await p.waitForTimeout(700);
  ok("open-now filter works", /\d+ result/.test(await p.innerText("main")));
  await p.getByRole("button", { name: "map view" }).click();
  await p.waitForTimeout(500);
  await p.context().close();
});
await step("tools", async () => {
  const p = await open();
  await go(p, "/zip-codes/");
  await p.locator("main form input").first().fill("901 Avenue C, Katy");
  await p.click("button:has-text('Find ZIP code')");
  ok("address gives ZIP 77493", await toast(p, "ZIP code 77493"));
  await go(p, "/map/counties/");
  await p.locator("main form input").first().fill("23501 Cinco Ranch Blvd, Katy TX 77494");
  await p.click("button:has-text('Find county')");
  ok("county found", await toast(p, "Fort Bend County"));
  await go(p, "/travel/");
  await p.getByLabel("To", { exact: true }).fill("Austin, TX");
  await p.click("button:has-text('Get distance')");
  ok("distance shown", await toast(p, "miles"));
  await go(p, "/travel/gas-prices/");
  await p.getByLabel(/Distance/).fill("100");
  await p.getByLabel(/Gas price/).fill("3");
  ok("fuel cost", await toast(p, "$12.00"));
  await go(p, "/prayer-times/");
  ok("countdown", await toast(p, "Time until"));
  await go(p, "/time/");
  await p.waitForTimeout(400);
  ok("clock", /\d+:\d\d:\d\d [AP]M/.test(await p.innerText("main")));
  await go(p, "/events/");
  await p.getByRole("button", { name: "Today" }).click();
  ok("events empty state", await toast(p, "Nothing listed for today"));
  await p.context().close();
});
await step("visitor", async () => {
  const p = await open();
  await login(p, "visitor");
  await go(p, "/business/abuelos-mexican-restaurant/");
  await p
    .locator("main")
    .getByRole("button", { name: /^Save Abuelo/ })
    .first()
    .click();
  await p
    .locator("main")
    .getByRole("button", { name: /^Remove Abuelo/ })
    .first()
    .waitFor();
  ok("save works", true);
  await p.getByRole("button", { name: "4 stars" }).click();
  await p.getByLabel("Your review", { exact: true }).fill("E2E review: good tacos and quick service.");
  await p.click("button:has-text('Send review')");
  ok("review sent", await toast(p, "will appear after we check it"));
  await go(p, "/dashboard/favorites/");
  ok("favorite listed", await toast(p, "Abuelo"));
  await p.getByLabel("New collection name").fill("Dinner " + Date.now());
  await p.click("button:has-text('Create')");
  ok("collection created", await toast(p, "Collection created"));
  await go(p, "/add-business/");
  await p.getByRole("link", { name: /List my restaurant/ }).click();
  await p.waitForURL(/add-business\/restaurant/);
  await p.click("button:has-text('Preview listing')");
  ok("listing form asks for missing details", await toast(p, "Enter the business name."));
  await p.getByLabel("Business name").fill("Visitor Bakery E2E");
  await p.getByLabel("Main category").selectOption({ label: "Bakeries & Donuts" });
  await p.click("button:text-is('Coffee Shops')");
  await p.getByLabel(/How are you connected/).selectOption("Owner");
  await p.getByLabel("Your name").fill("Vera Baker");
  await p.getByLabel("Street address").fill("5414 Franz Road");
  await p.getByLabel("ZIP code").fill("77493");
  await p.click("button:text-is('Takeout')");
  await p.getByLabel("Add opening hours now").check();
  await p.getByLabel("Mon opening time").fill("06:30");
  await p.waitForTimeout(700);
  await p.reload();
  await p.waitForTimeout(800);
  ok("listing draft comes back", (await p.getByLabel("Business name").inputValue()) === "Visitor Bakery E2E");
  await p.click("button:has-text('Preview listing')");
  ok("listing preview", (await toast(p, "6:30 AM")) && (await toast(p, "Coffee Shops")));
  await p.getByLabel(/These details are correct/).check();
  await p.click("button:has-text('Submit for review')");
  ok("business submitted", await toast(p, "waiting for review"));
  const { data: made } = await root
    .from("businesses")
    .select(
      "status,business_services(name),business_categories(category_id),business_claims(status),business_locations(business_hours(day,opens))",
    )
    .eq("slug", "visitor-bakery-e2e")
    .single();
  ok(
    "listing saved with hours, services, categories and a claim to approve",
    made.status === "pending" &&
      made.business_services.length === 1 &&
      made.business_categories.length === 2 &&
      made.business_claims[0]?.status === "pending" &&
      made.business_locations[0].business_hours.find((h) => h.day === 1)?.opens === "06:30:00",
    JSON.stringify(made),
  );
  await go(p, "/submit-event/");
  await p.waitForTimeout(1600);
  await p.getByLabel("Event name").fill("E2E Fair");
  await p.getByLabel("Category", { exact: true }).selectOption("family");
  await p.getByLabel(/^Starts/).fill("2027-05-01T10:00");
  await p.getByLabel(/^Ends/).fill("2027-05-01T14:00");
  await p.getByLabel("Place").fill("Katy City Park");
  await p.getByLabel("Street address").fill("5414 Franz Road");
  await p.getByLabel("Description").fill("A family fair with games and food for everyone.");
  await p.click("button:has-text('Submit for review')");
  ok("event submitted", await toast(p, "waiting for review"));
  await go(p, "/claim-business/");
  await p.fill("#cq", "chipotle");
  await p.click("button:has-text('Find my business')");
  await p.getByRole("link", { name: "Claim", exact: true }).first().click();
  await p.waitForURL(/dashboard\/claim/);
  await p.getByLabel(/How are you connected/).fill("I manage this restaurant.");
  await p.setInputFiles("#ev", {
    name: "proof.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 test"),
  });
  await p.click("button:has-text('Send claim')");
  ok("claim sent", await toast(p, "We have your claim"));
  for (const u of [
    "/dashboard/",
    "/dashboard/favorites/restaurant/",
    "/dashboard/reviews/",
    "/dashboard/history/",
    "/dashboard/submissions/",
    "/dashboard/notifications/",
    "/dashboard/profile/",
    "/dashboard/submit-job/",
  ]) {
    const r = await go(p, u);
    ok(`opens ${u}`, r.status() === 200 && p.url().includes(u));
  }
  await p.context().close();
});
await step("admin", async () => {
  const p = await open();
  await login(p, "admin");
  const pages = [
    "",
    "analytics/",
    "businesses/",
    "categories/",
    "neighborhoods/",
    "zip-codes/",
    "attractions/",
    "restaurants/",
    "schools/",
    "events/",
    "jobs/",
    "employers/",
    "deals/",
    "new-businesses/",
    "articles/",
    "pages/",
    "media/",
    "reviews/",
    "claims/",
    "users/",
    "submissions/",
    "import/",
    "settings/",
    "logs/",
  ];
  for (const u of pages) {
    const r = await go(p, "/admin/" + u);
    ok(`opens /admin/${u}`, r.status() === 200 && !(await p.getByText("could not be loaded").count()));
  }
  for (const u of pages.filter((x) => /^(cat|nei|zip|att|sch|eve|job|emp|dea|art|pag)/.test(x))) {
    const r = await go(p, `/admin/${u}new/`);
    await p
      .getByRole("button", { name: "Save", exact: true })
      .first()
      .waitFor({ timeout: 8000 })
      .catch(() => {});
    ok(
      `form /admin/${u}new/`,
      r.status() === 200 && (await p.getByRole("button", { name: "Save", exact: true }).count()) === 1,
    );
  }
  await go(p, "/admin/businesses/new/");
  await p.click("button:text-is('Save')");
  ok("empty form explains itself", await toast(p, "Name is required"));
  await p.fill("#i-name", "E2E Plumbing");
  await p.locator("#i-primary_category_id").selectOption({ label: "Plumbers (directory)" });
  await p.fill("#i-phone", "281-555-0188");
  await p.click("button:has-text('Save and publish')");
  await p.waitForURL(/businesses\/[0-9a-f-]{36}/);
  ok("business created", true);
  const bizUrl = p.url();
  await p.getByLabel("Street address").fill("5414 Franz Road");
  await p.getByLabel("ZIP code").fill("77493");
  await p.click("button:has-text('Find on map')");
  await p.waitForFunction(() => document.querySelector('[aria-label="Latitude"]')?.value);
  await p.click("button:has-text('Save locations')");
  ok("location saved", await toast(p, "Locations saved"));
  await p.waitForTimeout(800);
  await p
    .locator("section:has(h2:has-text('Opening hours'))")
    .getByRole("button", { name: "Add", exact: true })
    .first()
    .click();
  await p.click("button:has-text('Copy Monday to weekdays')");
  await p.click("button:has-text('Save hours')");
  ok("hours saved", await toast(p, "Hours saved"));
  let r = await go(p, "/business/e2e-plumbing/");
  ok("public page live at once", r.status() === 200 && (await p.innerText("main")).includes("9 a.m. to 5 p.m."));
  r = await go(p, "/directory/plumbers/");
  ok("category now lists it", (await p.innerText("main")).includes("E2E Plumbing"));
  await p.goto(bizUrl);
  await p.fill("#i-slug", "e2e-plumbing-co");
  await p.click("button:text-is('Save')");
  await saved(p);
  await p.waitForTimeout(500);
  await go(p, "/business/e2e-plumbing/");
  ok("old address redirects", p.url().includes("e2e-plumbing-co"));
  await go(p, "/admin/reviews/");
  await p.locator("li", { hasText: "E2E review" }).getByRole("button", { name: "Approve" }).click();
  ok("review approved", await toast(p, "Review approved"));
  await p.waitForTimeout(1000);
  await go(p, "/business/abuelos-mexican-restaurant/");
  ok("approved review is public", (await p.innerText("#reviews")).includes("E2E review"));
  await go(p, "/admin/claims/");
  await p.getByRole("button", { name: "Approve" }).first().click();
  await confirm(p, "Approve");
  ok("claim approved", await toast(p, "Claim approved"));
  await go(p, "/admin/submissions/");
  await p.locator("li", { hasText: "E2E Fair" }).getByRole("button", { name: "Approve" }).click();
  ok("event approved", await toast(p, "Published"));
  await go(p, "/events/");
  ok("event on calendar", (await p.innerText("main")).includes("E2E Fair"));
  await go(p, "/admin/articles/new/");
  await p.fill("#i-title", "E2E Article");
  await p.locator("[contenteditable]").click();
  await p.keyboard.type("Hello Katy readers.");
  await p.click("button:text-is('Save')");
  await p.waitForURL(/articles\/[0-9a-f-]{36}/);
  const a = p.url();
  await go(p, "/guides/e2e-article/");
  ok("draft is hidden", (await p.innerText("main")).includes("could not find"));
  await go(p, a.replace(BASE, "") + "preview/");
  ok("draft preview works", (await p.innerText("main")).includes("Hello Katy readers"));
  await p.goto(a);
  await p.getByRole("button", { name: "Delete" }).first().click();
  await confirm(p, "Delete");
  await p.waitForURL(/articles\/$/);
  ok("article deleted", true);
  await go(p, "/admin/settings/");
  const h = p.getByLabel("Heading", { exact: true });
  await p.waitForTimeout(1200);
  await h.fill("Explore Katy, Texas!");
  await p.click("button:has-text('Save homepage')");
  await saved(p);
  await p.waitForTimeout(1000);
  await go(p, "/");
  ok("homepage heading changed", (await p.innerText("h1")) === "Explore Katy, Texas!");
  await go(p, "/admin/settings/");
  await p.getByLabel("Heading", { exact: true }).fill("Explore Katy, Texas");
  await p.click("button:has-text('Save homepage')");
  await saved(p);
  await p.waitForTimeout(1000);
  await go(p, "/admin/import/");
  const csv =
    'Company,Category,Street,Zip Code,Phone Number,Hours,Services\nCSV One E2E,Plumbers,"100 Avenue A",77493,281-555-0111,Mo-Fr 08:00-17:00,Drains|Leaks\nCSV Two E2E,Electricians,"200 Avenue B",77493,281-555-0122,,\nBad Row,Nonsense,"1 A St",77493,,,\nWorse Row,Plumbers,"2 A St",123,,,\nE2E Plumbing,Plumbers,"5414 Franz Road",77493,281-555-0188,,\n';
  await p.setInputFiles("input[type=file]", { name: "test.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  ok("bad rows found before import", await toast(p, "4 rows look ready"));
  await p.getByText("Publish straight away").click();
  await p.click("button:has-text('Import 5 rows')");
  ok("import totals", await toast(p, "Added 2, updated 0, skipped 1, failed 2"));
  await go(p, "/business/csv-one-e2e/");
  ok("imported listing is live", (await p.innerText("main")).includes("Drains"));
  await go(p, "/admin/import/");
  await p.getByRole("button", { name: "Undo" }).first().click();
  await confirm(p, "Undo");
  ok("import undone", await toast(p, "2 removed"));
  await go(p, "/business/csv-one-e2e/");
  ok("rolled-back listing is gone", (await p.innerText("main")).includes("could not find"));
  await go(p, "/admin/businesses/");
  const rows = () => p.locator("main tbody tr").count(),
    count = async () => Number((await p.locator("main").innerText()).match(/([\d,]+) total/)[1].replace(",", ""));
  const every = await count();
  await p.getByLabel("ZIP code", { exact: true }).selectOption("77449");
  await p.waitForURL(/zip=77449/);
  await p.waitForTimeout(900);
  const inZip = await count();
  ok("filter by ZIP code", inZip > 0 && inZip < every, `${inZip} of ${every}`);
  await p.getByLabel("Category", { exact: true }).selectOption({ label: "Dentists" });
  await p.waitForURL(/category=/);
  await p.waitForTimeout(900);
  const both = await count();
  ok("two filters together", both > 0 && both < inZip && (await rows()) === Math.min(50, both), `${both}`);
  await p.getByLabel("Missing", { exact: true }).selectOption("phone");
  await p.waitForURL(/missing=phone/);
  await p.waitForTimeout(900);
  ok("filter by missing details", (await count()) <= both);
  await p.getByRole("link", { name: "Clear filters" }).click();
  await p.waitForTimeout(1500);
  ok("filters clear", (await count()) === every);
  await root.from("businesses").insert({ name: "Row Delete E2E", slug: "row-delete-e2e", status: "draft" });
  await go(p, "/admin/businesses/?q=Row%20Delete");
  await p.getByRole("link", { name: "Edit Row Delete E2E" }).click();
  await p.waitForURL(/businesses\/[0-9a-f-]{36}/);
  ok("edit button opens the record", (await p.locator("#i-name").inputValue()) === "Row Delete E2E");
  await go(p, "/admin/businesses/?q=Row%20Delete");
  await p.locator("tbody tr", { hasText: "Row Delete E2E" }).getByRole("button", { name: "Delete" }).click();
  await confirm(p, "Delete");
  ok("delete button removes the record", await toast(p, "Nothing matches"));
  await go(p, "/admin/photos/");
  const pic = "https://raw.githubusercontent.com/opencv/opencv/4.x/samples/data/building.jpg",
    line = (slug, img) =>
      `Name ${slug},https://explorekatytx.com/business/${slug}/,${img},https://www.example.com/katy`;
  await p.waitForTimeout(1200);
  await p.setInputFiles("input[type=file]", {
    name: "covers.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      [
        "Name,Page,Image URL,Image source",
        line("abuelos-mexican-restaurant", pic),
        line("1463-auto-repair-llc", pic),
        line("3-little-pigs-ramen", '"https://mt1.google.com/vt/lyrs=s&x=1&y=2&z=18"'),
        line("5-oclock-spot-grille", "https://raw.githubusercontent.com/github/explore/main/none.png"),
      ].join("\n"),
    ),
  });
  ok("Google pictures left out", await toast(p, "1 Google pictures left out"));
  await p.click("button:has-text('Save 2 cover photos')", { timeout: 30000 });
  ok("covers saved", await toast(p, "2 saved."));
  await go(p, "/business/1463-auto-repair-llc/");
  ok(
    "cover shows with its credit",
    (await p.innerText("main")).includes("Photo: example.com") &&
      (await p
        .locator("main figure img")
        .first()
        .evaluate((i) => i.decode().then(() => i.naturalWidth > 100))),
  );
  const blocked = await p.request.post(BASE + "/api/admin/covers/", {
    data: { image: "https://localhost/x.png", host: "example.com", slugs: ["3-little-pigs-ramen"], replace: false },
  });
  ok("inside addresses are refused", blocked.status() === 422, String(blocked.status()));
  await root.from("businesses").update({ cover_url: null }).eq("slug", "1463-auto-repair-llc");
  const { data: cr } = await root.from("businesses").select("image_credit").eq("slug", "1463-auto-repair-llc").single();
  ok("old credit goes with the old cover", cr.image_credit === null);
  const t = await p.request.get(BASE + "/api/admin/export/?entity=businesses");
  ok("export has every business", (await t.text()).split("\r\n").length > 1200);
  await p.goto(bizUrl);
  await p.getByRole("button", { name: "Archive" }).click();
  ok("archived", await toast(p, "Archived"));
  await p.waitForTimeout(500);
  await go(p, "/business/e2e-plumbing-co/");
  ok("archived listing is hidden", (await p.innerText("main")).includes("could not find"));
  await p.context().close();
});
await step("owner", async () => {
  const p = await open();
  await login(p, "owner");
  for (const s of [
    "",
    "list/",
    "information/",
    "photos/",
    "services/",
    "hours/",
    "reviews/",
    "events/",
    "offers/",
    "inquiries/",
    "analytics/",
  ]) {
    const r = await go(p, "/dashboard/business/" + s);
    ok(`opens /dashboard/business/${s}`, r.status() === 200);
  }
  await go(p, "/dashboard/business/information/");
  await p.getByLabel(/^Short description/).fill("Family-run Mexican grill on Clay Road.");
  await p.click("button:has-text('Save details')");
  ok("owner saves description", await saved(p));
  await go(p, "/business/basas-mexican-grill/");
  ok("description is public", (await p.innerText("main")).includes("Family-run Mexican grill"));
  await go(p, "/dashboard/business/information/");
  await p.getByLabel("Phone", { exact: true }).fill("281-555-0199");
  await p.click("button:has-text('Request these changes')");
  ok("phone change needs approval", await toast(p, "Sent for approval"));
  await go(p, "/dashboard/business/photos/");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAIAAAAiOjnJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAD8klEQVR4nO2UUQnAUACEFmOfr38ZK63ExjERTHDKXdwnWoC3M7jatAX44FwKq7BOYRXB+cu/9lh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7BxgprL0DjBTW3gFGCmvvACOFtXeAkcLaO8BIYe0dYKSw9g4wUlh7B0oKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wEhh7R1gpLD2DjBSWHsHGCmsvQOMFNbeAUYKa+8AI4W1d4CRwto7wMgDMWOPISZgoGAAAAAASUVORK5CYII=",
    "base64",
  );
  await p.waitForTimeout(1200);
  await p.getByLabel("logo").first().setInputFiles({ name: "l.png", mimeType: "image/png", buffer: png });
  await p.getByRole("button", { name: "Remove logo" }).waitFor();
  await p.click("button:has-text('Save images')");
  ok("logo uploaded", await toast(p, "Images saved"));
  await p.waitForTimeout(1500);
  const linkBox = p.getByLabel("Link to a cover photo");
  await linkBox.fill("https://lh3.googleusercontent.com/p/abc");
  await linkBox.press("Enter");
  ok("owner is told why a Google link will not do", await toast(p, "Google picture links stop working"));
  await linkBox.fill("https://raw.githubusercontent.com/opencv/opencv/4.x/samples/data/building.jpg");
  await linkBox.press("Enter");
  await p.getByRole("button", { name: "Remove cover photo" }).waitFor();
  await p.waitForTimeout(4500);
  await p.click("button:has-text('Save images')");
  ok("owner adds a cover from a link", await toast(p, "Images saved"));
  await go(p, "/business/basas-mexican-grill/");
  ok("owner's cover is public", (await p.locator("main figure img").first().getAttribute("src")).includes("media"));
  await go(p, "/dashboard/business/services/");
  await p.getByRole("button", { name: "Add", exact: true }).click();
  await p.getByLabel("Name").last().fill("Fajita plate");
  await p.getByLabel("Price").last().fill("$15");
  await p.click("button:has-text('Save services')");
  ok("service saved", await toast(p, "Services saved"));
  await go(p, "/dashboard/business/reviews/");
  const rb = p.getByLabel("Your reply");
  if (!(await rb.count())) await p.getByRole("button", { name: "Edit reply" }).first().click();
  await p.getByLabel("Your reply").first().fill("Thank you for visiting us.");
  await p
    .getByRole("button", { name: /^(Reply|Update reply)$/ })
    .first()
    .click();
  ok("reply sent", await toast(p, "Reply sent"));
  await go(p, "/dashboard/business/offers/");
  await p.getByLabel(/^Offer/).fill("Taco Tuesday");
  await p.click("button:has-text('Submit offer')");
  ok("offer sent", await toast(p, "Offer sent"));
  await p.context().close();
});
await step("tracking", async () => {
  const p = await open(),
    n = async (t) =>
      (await root.from("analytics_events").select("*", { count: "exact", head: true }).eq("type", t)).count,
    v = await n("page_view"),
    d = await n("phone_click");
  await go(p, "/business/basas-mexican-grill/");
  await p.waitForTimeout(900);
  await p
    .locator("[data-track=phone_click]")
    .first()
    .evaluate((e) => {
      e.addEventListener("click", (x) => x.preventDefault());
      e.click();
    });
  await p.waitForTimeout(1200);
  ok("page view recorded", (await n("page_view")) > v);
  ok("phone click recorded", (await n("phone_click")) > d);
  await p.click("summary:has-text('Send a message')");
  await p.waitForTimeout(1600);
  await p.getByLabel("Your name").fill("A Customer");
  await p.getByLabel("Email", { exact: true }).fill("c@example.test");
  await p.getByLabel(/^Message/).fill("Do you cater for forty people?");
  await p.click("button:text-is('Send message')");
  ok("inquiry sent", await toast(p, "can reply to your email"));
  const c = await browser.newContext({ userAgent: UA, extraHTTPHeaders: { "sec-gpc": "1" } }),
    q = await c.newPage(),
    b = await n("page_view");
  await q.request.post(BASE + "/api/track/", {
    data: { visitor: crypto.randomUUID(), session: crypto.randomUUID(), path: "/", events: [{ type: "page_view" }] },
  });
  ok("privacy signal respected", (await n("page_view")) === b);
  await go(p, "/contact/");
  await p.waitForTimeout(1600);
  await p.getByLabel("Your name").fill("A Guest");
  await p.getByLabel("Email", { exact: true }).fill("g@example.test");
  await p.getByLabel(/^Topic/).selectOption("Advertising");
  await p.getByRole("textbox", { name: "Message" }).fill("A question from a guest.");
  await p.click("button:text-is('Send message')");
  ok("contact form", await toast(p, "We have your message"));
  await c.close();
  await p.context().close();
});
await root.from("businesses").delete().in("slug", ["e2e-plumbing", "e2e-plumbing-co", "visitor-bakery-e2e"]);
await browser.close();
console.log(`\n${pass} checks passed, ${fails.length} failed`);
if (problems.length) console.log("Page problems:\n" + [...new Set(problems)].join("\n"));
process.exit(fails.length ? 1 : 0);
