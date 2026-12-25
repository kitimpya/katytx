// Email notifications. Run against a local build started with RESEND_API_KEY=test and RESEND_API_URL=http://localhost:4999.
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import pg from "pg";
const B = "http://localhost:3000",
  mail = [];
let down = false,
  failed = 0;
const srv = createServer((q, r) => {
  let b = "";
  q.on("data", (d) => (b += d));
  q.on("end", () => {
    if (down) r.statusCode = 500;
    else mail.push(...JSON.parse(b));
    r.end("{}");
  });
}).listen(4999);
const ok = (n, c, x = "") => {
    console.log(c ? "ok  " : "FAIL", n, c ? "" : x);
    if (!c) failed++;
  },
  wait = async (f) => {
    for (let i = 0; i < 20 && !f(); i++) await new Promise((r) => setTimeout(r, 300));
    return f();
  };
const db = new pg.Client("postgresql://postgres:postgres@127.0.0.1:54322/postgres");
await db.connect();
await db.query("delete from inquiries where email = 'c@example.test'");
await db.query("update notifications set emailed_at = now()");
const br = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" }),
  p = await br.newPage();
const contact = async (text) => {
  await p.goto(B + "/contact/");
  const f = p.locator("main form").first();
  await f.locator("[name=name]").fill("Sample Person");
  await f.locator("[name=email]").fill("person@example.test");
  await f.locator("[name=message]").fill(text);
  await p.waitForTimeout(1800);
  await f.locator("button:not([type=button])").last().click();
  await p.waitForTimeout(1500);
};
down = true;
await contact("First <b>message</b> while the email service is down.");
ok(
  "nothing is lost when the service is down",
  (await db.query("select 1 from notifications where emailed_at is null")).rowCount === 1,
);
down = false;
await contact("Second message, sent when it works again.");
await wait(() => mail.length >= 2);
ok("both messages arrive, once each", mail.length === 2, JSON.stringify(mail).slice(0, 400));
ok(
  "they go to the administrator",
  mail.every((m) => m.to[0] === "admin@example.test"),
);
ok(
  "a reply goes to the sender",
  mail.every((m) => m.reply_to === "person@example.test"),
);
ok("text from visitors is made safe", mail[0]?.html.includes("&lt;b&gt;") && !mail[0].html.includes("<b>message"));
// A customer writes to a claimed business
const o = (await db.query("select business_id b, user_id u from business_owners limit 1")).rows[0];
if (o) {
  await db.query(
    "insert into inquiries (business_id,name,email,message) values ($1,'A Customer','c@example.test','Are you open?')",
    [o.b],
  );
  mail.length = 0;
  await contact("Third message, which also sends what is waiting.");
  await wait(() => mail.length >= 2);
  const m = mail.find((x) => x.subject === "New customer inquiry");
  ok(
    "the owner gets the customer's message",
    m?.html.includes("Are you open?") && m.reply_to === "c@example.test",
    JSON.stringify(mail.map((x) => x.subject)),
  );
} else console.log("     no sample owner, inquiry skipped");
const g = await db.query(
  "select has_column_privilege('authenticated','public.notifications','read_at','update') r, has_column_privilege('authenticated','public.notifications','title','update') t",
);
ok("people can mark as read but not edit", g.rows[0].r && !g.rows[0].t);
await db.end();
await br.close();
srv.close();
console.log(failed ? `${failed} failed` : "All mail checks passed");
process.exit(failed ? 1 : 0);
