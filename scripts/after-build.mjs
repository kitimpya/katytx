// Leaves a note for scripts/start.mjs when the build had a database, so the finished pages are kept.
import { existsSync, writeFileSync } from "node:fs";
const data = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
if (existsSync(".next/standalone")) writeFileSync(".next/standalone/.pages-built", data ? "yes" : "no");
console.log(data ? "All pages were made with live data." : "No database during the build. The server makes the pages.");
