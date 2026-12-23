// Runs before each build. Next.js loads at most 4 pages in advance at a time, a limit made for older connections.
// The live site uses HTTP/2, so 10 at a time is fine. If a new Next.js version looks different, nothing is changed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
for (const kind of ["", "esm/"]) {
  const file = `node_modules/next/dist/${kind}client/components/segment-cache/scheduler.js`,
    from = "return inProgressRequests < 4;",
    to = "return inProgressRequests < 10;",
    code = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (code.split(from).length === 2) writeFileSync(file, code.replace(from, to));
  else if (!code.includes(to)) console.log(`Preloading keeps the Next.js limit (${file} has changed).`);
}
