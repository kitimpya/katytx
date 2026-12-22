// Starts the site in the container: prepares the database when DATABASE_URL is set, then runs the server.
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
if (process.env.DATABASE_URL) {
  console.log("Checking the database…");
  const r = spawnSync("node", ["scripts/setup-database.mjs"], { stdio: "inherit" });
  if (r.status) console.error("The database was not changed. The site starts anyway. Read the message above.");
}
const port = process.env.PORT || "80",
  token = randomUUID(),
  { DATABASE_URL: _, ...env } = process.env;
const site = spawn("node", ["server.js"], {
  stdio: "inherit",
  env: { ...env, PORT: port, HOSTNAME: "0.0.0.0", START_TOKEN: token },
});
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => site.kill(s));
site.on("exit", (c) => process.exit(c ?? 1));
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
