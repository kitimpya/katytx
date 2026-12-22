import "server-only";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { secretDb } from "./supabase/server";
/** Shared limiter stored in Postgres. The address is hashed with a daily salt and never saved in readable form. */
export async function allow(name: string, max: number, seconds: number) {
  const h = await headers(),
    ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local",
    db = secretDb();
  if (!db) return true;
  const key = createHash("sha256")
    .update(`${name}|${ip}|${new Date().toISOString().slice(0, 10)}|${process.env.SUPABASE_SECRET_KEY}`)
    .digest("hex")
    .slice(0, 40);
  const { data, error } = await db.rpc("hit_limit", { k: `${name}:${key}`, max_hits: max, secs: seconds });
  return error ? true : data !== false;
}
