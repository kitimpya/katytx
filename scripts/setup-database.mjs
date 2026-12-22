// Creates the tables, security rules and starting Katy data in a new Supabase project.
// Usage: put DATABASE_URL in .env.local, then: npm run setup
import { readFileSync, readdirSync } from "node:fs";
import pg from "pg";
const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    "Add DATABASE_URL to .env.local first. In Supabase: Connect > Session pooler > copy the URI and put in your password.",
  );
  process.exit(1);
}
const local = /127\.0\.0\.1|localhost/.test(url);
const db = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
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
