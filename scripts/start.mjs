// Starts the live site: prepares the database when DATABASE_URL is set, then runs the server.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
const port = process.env.PORT || "3000",
  token = randomUUID(),
  { DATABASE_URL: _, ...env } = process.env;
let child;
for (const s of ["SIGTERM", "SIGINT"])
  process.on(s, () => {
    if (child) child.kill(s);
    process.exit(0);
  });
if (process.env.DATABASE_URL) {
  // Hosts expect an answer within a minute, and the first setup can take longer.
  const wait = createServer((_q, r) => {
    r.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    });
    r.end(
      '<!doctype html><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="10"><title>Explore Katy TX</title><p style="font:18px sans-serif;margin:20vh auto;max-width:28rem;padding:1rem">Explore Katy TX is getting ready. This page opens the site by itself in a minute or two.</p>',
    );
  });
  await new Promise((ok) => wait.listen(Number(port), "0.0.0.0", ok));
  console.log("Checking the database…");
  const code = await new Promise((ok) => {
    child = spawn("node", ["scripts/setup-database.mjs"], { stdio: "inherit" });
    child.on("exit", ok);
  });
  if (code) console.error("The database was not set up. The site starts anyway. Read the message above.");
  wait.closeAllConnections();
  await new Promise((ok) => wait.close(ok));
}
const cmd = existsSync("server.js")
  ? ["server.js"]
  : ["node_modules/next/dist/bin/next", "start", "-p", port, "-H", "0.0.0.0"];
child = spawn("node", cmd, { stdio: "inherit", env: { ...env, PORT: port, HOSTNAME: "0.0.0.0", START_TOKEN: token } });
child.on("exit", (c) => process.exit(c ?? 1));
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
