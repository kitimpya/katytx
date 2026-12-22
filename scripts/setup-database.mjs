// Creates the tables, security rules and starting Katy data in a new Supabase project.
// Usage: put DATABASE_URL in .env.local, then: npm run setup
import { existsSync, readFileSync, readdirSync } from "node:fs";
import pg from "pg";
const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    "Add DATABASE_URL to .env.local first. In Supabase: Connect > Session pooler > copy the URI and put in your password.",
  );
  process.exit(1);
}
const local = /127\.0\.0\.1|localhost/.test(url);
const caFile = process.env.DATABASE_CA_FILE || "certs/supabase-ca.crt";
if (!local && !existsSync(caFile)) {
  console.error(`Missing ${caFile}. It proves that your password goes to the real Supabase server.`);
  process.exit(1);
}
const db = new pg.Client({
  connectionString: url,
  ssl: local ? false : { ca: readFileSync(caFile, "utf8"), rejectUnauthorized: true },
});
try {
  await db.connect();
} catch (e) {
  console.error("Could not connect:", e.message, "\nCheck the password and use the Session pooler address.");
  process.exit(1);
}
try {
  await db.query(
    "create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text)",
  );
  const done = new Set(
    (await db.query("select version from supabase_migrations.schema_migrations")).rows.map((r) => r.version),
  );
  for (const f of readdirSync("supabase/migrations")
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    const [, version, name] = f.match(/^(\d+)_(.+)\.sql$/);
    if (done.has(version)) {
      console.log("Already done:", name);
      continue;
    }
    await db.query("begin");
    await db.query(readFileSync(`supabase/migrations/${f}`, "utf8"));
    await db.query("insert into supabase_migrations.schema_migrations (version, name) values ($1, $2)", [
      version,
      name,
    ]);
    await db.query("commit");
    console.log("Done:", name);
  }
  const { rows } = await db.query("select count(*)::int n from public.pages");
  if (rows[0].n) console.log("Starting data is already there. Left as it is.");
  else {
    console.log("Loading Katy data…");
    await db.query(readFileSync("supabase/seed/reference.sql", "utf8"));
  }
  // Accounts made in Supabase before the tables existed have no profile yet.
  await db.query(`insert into public.profiles (id, email, full_name)
    select id, email, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 120) from auth.users on conflict (id) do nothing`);
  await db.query(
    "insert into public.user_roles (user_id, role) select id, 'visitor' from public.profiles on conflict do nothing",
  );
  // "super_admin" in app_metadata can only be set from the Supabase side, never by the person signing in.
  const marked = await db.query(`insert into public.user_roles (user_id, role)
    select u.id, r from auth.users u, unnest(array['admin','super_admin']) r
    where u.raw_app_meta_data ->> 'super_admin' = 'true' and u.email_confirmed_at is not null on conflict do nothing returning user_id`);
  if (marked.rowCount) console.log("The account marked as super administrator in Supabase now has that role.");
  const boss = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (boss) {
    await db.query("insert into private.super_admin_emails (email) values ($1) on conflict do nothing", [boss]);
    const { rowCount } = await db.query(
      "insert into public.user_roles (user_id, role) select u.id, r from auth.users u, unnest(array['admin','super_admin']) r where lower(u.email) = $1 and u.email_confirmed_at is not null on conflict do nothing",
      [boss],
    );
    console.log(
      rowCount
        ? `${boss} is now the super administrator.`
        : `${boss} becomes the super administrator after registering and confirming the email.`,
    );
  }
  const c = (
    await db.query(
      "select (select count(*) from businesses) b, (select count(*) from schools) s, (select count(*) from attractions) a, (select count(*) from pages) p",
    )
  ).rows[0];
  console.log(`Ready: ${c.b} businesses, ${c.s} schools, ${c.a} attractions, ${c.p} pages.`);
  await db.query("notify pgrst, 'reload schema'");
} catch (e) {
  await db.query("rollback").catch(() => {});
  console.error("Setup stopped, and the unfinished step was undone:", e.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
