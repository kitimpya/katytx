// Usage: npm run make-admin -- you@example.com   (register and confirm that email on the site first)
import { createClient } from "@supabase/supabase-js";
const email = process.argv[2]?.toLowerCase(),
  url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.SUPABASE_SECRET_KEY;
if (!email || !url || !key) {
  console.error("Usage: npm run make-admin -- you@example.com (needs .env.local with the Supabase values)");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } }),
  { data } = await db.from("profiles").select("id").eq("email", email).maybeSingle();
if (!data) {
  console.error(`No account uses ${email}. Register it on the site first.`);
  process.exit(1);
}
// The first administrator becomes the super administrator, who can add and remove the others.
const { count } = await db.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "super_admin"),
  roles = count ? ["admin"] : ["admin", "super_admin"],
  { error } = await db.from("user_roles").upsert(roles.map((role) => ({ user_id: data.id, role })));
if (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(
  `${email} is now ${roles.length > 1 ? "the super administrator" : "an administrator"}. Turn on two-step sign-in in Profile Settings.`,
);
