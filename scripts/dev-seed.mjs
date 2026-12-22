// Development only: sample accounts, reviews and statistics so every dashboard can be tried on a local database.
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  key = process.env.SUPABASE_SECRET_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) {
  console.error("Stopped: sample data can only go into a local database, not", url || "(no address)");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } }),
  must = ({ data, error }) => {
    if (error) throw error;
    return data;
  };
const user = async (email, name) => {
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: "local-test-only-1",
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error && error.code !== "email_exists") throw error;
  return data.user?.id ?? must(await db.from("profiles").select("id").eq("email", email).single()).id;
};
const admin = await user("admin@example.test", "Sample Admin"),
  owner = await user("owner@example.test", "Sample Owner"),
  visitor = await user("visitor@example.test", "Sample Visitor"),
  other = await user("other@example.test", "Second Visitor");
must(
  await db.from("user_roles").upsert([
    { user_id: admin, role: "admin" },
    { user_id: admin, role: "super_admin" },
    { user_id: owner, role: "business_owner" },
  ]),
);
const b = must(await db.from("businesses").select("id,name,slug").eq("slug", "basas-mexican-grill").single()),
  all = must(await db.from("businesses").select("id,slug").limit(12));
must(await db.from("business_owners").upsert({ business_id: b.id, user_id: owner }));
must(
  await db.from("reviews").upsert(
    [
      {
        business_id: b.id,
        user_id: visitor,
        author_name: "Sample Visitor",
        rating: 5,
        body: "Development sample review. Not a real customer.",
        status: "approved",
      },
      {
        business_id: b.id,
        user_id: other,
        author_name: "Second Visitor",
        rating: 4,
        body: "Development sample review waiting for approval.",
        status: "pending",
      },
    ],
    { onConflict: "business_id,user_id" },
  ),
);
const { count } = await db.from("analytics_sessions").select("*", { count: "exact", head: true });
if (!count) {
  const pages = ["/", "/zip-codes/", "/restaurants/mexican/", "/prayer-times/", "/zip-codes/77494/"],
    s = [],
    e = [];
  for (let i = 0; i < 240; i++) {
    const id = crypto.randomUUID(),
      v = crypto.randomUUID(),
      t = new Date(Date.now() - Math.random() * 40 * 864e5),
      n = 1 + (i % 4);
    s.push({
      id,
      visitor_id: v,
      is_new: i % 3 > 0,
      started_at: t,
      last_seen_at: new Date(+t + n * 40e3),
      pageviews: n,
      channel: ["Organic search", "Direct", "Social", "Referral"][i % 4],
      referrer_host: i % 4 === 0 ? "google.com" : null,
      landing_path: pages[i % 5],
      exit_path: pages[(i + 1) % 5],
      country: i % 6 ? "US" : "KE",
      region: i % 6 ? ["TX", "TX", "TX", "CA", "LA"][i % 5] : null,
      city: i % 6 ? "Katy" : "Nairobi",
      device: i % 3 ? "Mobile" : "Desktop",
      browser: i % 2 ? "Chrome" : "Safari",
      os: i % 2 ? "Android" : "iOS",
      screen: i % 3 ? "390x844" : "1440x900",
    });
    for (let j = 0; j < n; j++)
      e.push({ session_id: id, visitor_id: v, type: "page_view", path: pages[(i + j) % 5], created_at: t });
    const x = all[i % 12];
    e.push({
      session_id: id,
      visitor_id: v,
      type: "page_view",
      path: `/business/${x.slug}/`,
      entity_type: "business",
      entity_id: i % 3 ? x.id : b.id,
      created_at: t,
    });
    if (i % 5 === 0)
      e.push({
        session_id: id,
        visitor_id: v,
        type: "phone_click",
        entity_type: "business",
        entity_id: b.id,
        created_at: t,
      });
  }
  must(await db.from("analytics_sessions").insert(s));
  must(await db.from("analytics_events").insert(e));
  must(
    await db.from("search_logs").insert(
      ["pizza", "plumber", "typhoon texas", "77494", "ice skating"].flatMap((term, i) =>
        Array.from({ length: 9 - i }, () => ({
          term,
          results: term === "ice skating" ? 0 : 12,
          session_id: s[i].id,
        })),
      ),
    ),
  );
}
console.log("Sample accounts ready (password local-test-only-1): admin@, owner@, visitor@, other@example.test");
