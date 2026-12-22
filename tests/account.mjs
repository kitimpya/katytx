// Browser test of password reset, two-step sign-in and account deletion. Needs the local stack and "npm start".
import { createHmac } from "node:crypto";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
const BASE = process.env.E2E_URL ?? "http://localhost:3000",
  MAIL = "http://127.0.0.1:54324",
  API = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(API)) throw new Error("Run this only against a local database.");
const root = createClient(API, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }),
  browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" }),
  page = async () => (await browser.newContext()).newPage();
let failed = 0;
const ok = (n, c, x = "") => {
  console.log(c ? "ok  " : "FAIL", n, c ? "" : x);
  if (!c) failed++;
};
const totp = (secret) => {
  const bits = [...secret]
      .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0"))
      .join(""),
    key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2))),
    t = Buffer.alloc(8);
  t.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", key).update(t).digest(),
    o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
};
const nextCode = async () => new Promise((r) => setTimeout(r, 30500 - (Date.now() % 30000)));
const email = `account-${Date.now()}@example.test`,
  first = "first-test-pass-1",
  second = "second-test-pass-2",
  third = "third-test-pass-3";
const { data: made, error } = await root.auth.admin.createUser({
  email,
  password: first,
  email_confirm: true,
  user_metadata: { full_name: "Account Test" },
});
if (error) throw error;
const id = made.user.id;
const signIn = async (p, pw) => {
  await p.goto(`${BASE}/login/`);
  await p.fill("#email", email);
  await p.fill("#password", pw);
  await p.click("button:has-text('Sign in')");
};
const resetLink = async () => {
  await fetch(`${MAIL}/api/v1/messages`, { method: "DELETE" });
  const p = await page();
  await p.goto(`${BASE}/forgot-password/`);
  await p.locator("main input[type=email]").fill(email);
  await p.locator("main form button[type=submit], main form button").last().click();
  for (let i = 0; i < 20; i++) {
    const m = (await (await fetch(`${MAIL}/api/v1/messages`)).json()).messages?.[0];
    if (m) {
      const body = await (await fetch(`${MAIL}/api/v1/message/${m.ID}`)).json();
      return body.HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
    }
    await p.waitForTimeout(500);
  }
  return null;
};
// Password reset, opened in a different browser from the one that asked for it.
const link = await resetLink();
ok("reset email arrives", !!link);
const a = await page();
await a.goto(link);
ok("link opens the reset page", a.url().includes("/reset-password/"), a.url());
await a.locator("input[type=password]").first().fill(second);
await a.locator("main form button").last().click();
await a.waitForURL(/dashboard/, { timeout: 10000 }).catch(() => {});
ok("new password is saved", a.url().includes("/dashboard/"), a.url());
const used = await page();
await used.goto(link);
ok("link works once", used.url().includes("error=link"), used.url());
const o = await page();
await signIn(o, first);
await o.waitForTimeout(1500);
ok("old password stops working", o.url().includes("/login/"), o.url());
// Two-step sign-in
const b = await page();
await signIn(b, second);
await b.waitForURL(/dashboard/);
await b.goto(`${BASE}/dashboard/profile/`);
await b.click("button:has-text('Set up')");
const secret = (await b.locator("code").first().textContent()).trim();
ok("QR code shows", await b.locator("img[alt^='QR code']").isVisible());
await b.locator("input[autocomplete=one-time-code]").fill("000000");
await b.click("button:has-text('Turn on')");
await b.waitForTimeout(1500);
ok("wrong code is refused", await b.locator("button:has-text('Turn on')").isVisible());
await b.locator("input[autocomplete=one-time-code]").fill(totp(secret));
await b.click("button:has-text('Turn on')");
await b
  .locator("text=On. You enter a code")
  .waitFor({ timeout: 10000 })
  .catch(() => {});
ok("two-step sign-in turns on", await b.locator("text=On. You enter a code").isVisible());
const c = await page();
await signIn(c, second);
await c.waitForURL(/verify/, { timeout: 10000 }).catch(() => {});
ok("sign-in asks for the code", c.url().includes("/login/verify/"), c.url());
await c.goto(`${BASE}/dashboard/`);
ok("dashboard stays closed without the code", c.url().includes("/login/verify/"), c.url());
await nextCode();
await c.locator("main input:not([type=hidden])").first().fill(totp(secret));
await c.locator("main form button").last().click();
await c.waitForURL(/\/dashboard\//, { timeout: 10000 }).catch(() => {});
ok("code opens the dashboard", new URL(c.url()).pathname.startsWith("/dashboard/"), c.url());
// The database itself must refuse an administrator who skipped the code.
await root.from("user_roles").upsert({ user_id: id, role: "admin" });
const raw = createClient(API, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
await raw.auth.signInWithPassword({ email, password: second });
const { data: biz } = await root
  .from("businesses")
  .select("id,description")
  .eq("status", "published")
  .limit(1)
  .single();
await root.from("business_owners").insert({ business_id: biz.id, user_id: id });
await root.from("notifications").insert({ user_id: id, title: "Private test note" });
const edit = await raw.from("businesses").update({ description: "changed without code" }).eq("id", biz.id).select("id"),
  notes = await raw.from("notifications").select("id"),
  renamed = await raw.from("profiles").update({ full_name: "Changed" }).eq("id", id).select("id"),
  reset = await raw.auth.updateUser({ password: "attacker-pass-9" });
ok("database refuses an owner's edit without the code", !edit.data?.length, JSON.stringify(edit));
ok("database hides private data without the code", !notes.data?.length, JSON.stringify(notes));
ok("database refuses profile changes without the code", !renamed.data?.length, JSON.stringify(renamed));
ok("password cannot change without the code", !!reset.error);
const withNote = await root.from("notifications").select("id").eq("user_id", id);
ok("the private note really exists", withNote.data?.length === 1, JSON.stringify(withNote));
const seen = await raw.from("user_roles").select("user_id").neq("user_id", id);
ok("database refuses an administrator without the code", !seen.data?.length, JSON.stringify(seen));
await root.from("user_roles").delete().eq("user_id", id).eq("role", "admin");
// Reset with two-step sign-in on
const link2 = await resetLink();
const d = await page();
await d.goto(link2);
const setThird = async () => {
  await d.locator("input[type=password]").first().fill(third);
  await d.locator("main form button").last().click();
};
await setThird();
await d.waitForURL(/verify/, { timeout: 10000 }).catch(() => {});
ok("reset asks for the code first", d.url().includes("/login/verify/"), d.url());
await nextCode();
await d.locator("main input:not([type=hidden])").first().fill(totp(secret));
await d.locator("main form button").last().click();
await d.waitForURL(/reset-password/, { timeout: 10000 }).catch(() => {});
await setThird();
await d.waitForURL(/\/dashboard\//, { timeout: 10000 }).catch(() => {});
ok("reset finishes after the code", new URL(d.url()).pathname.startsWith("/dashboard/"), d.url());
// Account deletion
await d.goto(`${BASE}/dashboard/profile/`);
const remove = async (text) => {
  await d.click("button:has-text('Delete my account')");
  const box = d.getByRole("alertdialog").or(d.getByRole("dialog")).last();
  await box.locator("input, textarea").first().fill(text);
  await box.getByRole("button", { name: "Delete my account" }).click();
  await d.waitForTimeout(2500);
};
await remove("wrong@example.test");
ok("wrong email does not delete", !!(await root.auth.admin.getUserById(id)).data.user);
await d.goto(`${BASE}/dashboard/profile/`);
await remove(email);
ok("account is deleted", !(await root.auth.admin.getUserById(id)).data.user);
ok("profile is deleted", !(await root.from("profiles").select("id").eq("id", id)).data.length);
await d.goto(`${BASE}/dashboard/`);
ok("deleted person is signed out", d.url().includes("/login/"), d.url());
await browser.close();
console.log(failed ? `${failed} failed` : "All account checks passed");
process.exit(failed ? 1 : 0);
