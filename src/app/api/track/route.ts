import { headers } from "next/headers";
import { z } from "zod";
import { allow } from "@/lib/limit";
import { secretDb } from "@/lib/supabase/server";
import { channelOf, parseUa } from "@/lib/visit";
const TYPES = [
  "page_view",
  "ping",
  "phone_click",
  "website_click",
  "directions_click",
  "booking_click",
  "favorite_click",
  "share_click",
  "contact_submit",
  "inquiry",
  "zip_finder",
  "county_finder",
  "map_interaction",
  "distance_calc",
  "fuel_calc",
  "prayer_settings",
  "calendar_interaction",
  "pagination",
  "calendar_add",
  "email_click",
  "apply_click",
] as const;
const id = z.uuid(),
  Body = z.object({
    visitor: id,
    session: id,
    is_new: z.boolean().optional(),
    referrer: z.string().max(600).optional(),
    screen: z
      .string()
      .regex(/^\d{2,5}x\d{2,5}$/)
      .optional(),
    path: z.string().max(300).startsWith("/"),
    query: z.string().max(300).optional(),
    events: z
      .array(
        z.object({
          type: z.enum(TYPES),
          path: z.string().max(300).startsWith("/").optional(),
          entity_type: z.enum(["business", "restaurant", "attraction", "event", "school", "job"]).optional(),
          entity_id: id.optional(),
          label: z.string().max(200).optional(),
        }),
      )
      .min(1)
      .max(20),
  });
export async function POST(req: Request) {
  const h = await headers();
  if (h.get("sec-gpc") === "1" || h.get("dnt") === "1") return new Response(null, { status: 204 });
  const ua = parseUa(h.get("user-agent") ?? ""),
    db = secretDb();
  if (ua.bot || !db) return new Response(null, { status: 204 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Invalid event" }, { status: 400 });
  if (/^\/(admin|dashboard|login)/.test(p.data.path)) return new Response(null, { status: 204 });
  if (!(await allow("track", 600, 3600))) return new Response(null, { status: 429 });
  const c = channelOf(p.data.referrer ?? "", p.data.query ?? "", h.get("host") ?? ""),
    // Cloudflare adds these when it stands in front of the site. Without it, locations stay empty.
    city = h.get("cf-ipcity");
  const { error } = await db.rpc("track", {
    s: {
      visitor: p.data.visitor,
      session: p.data.session,
      is_new: p.data.is_new,
      path: p.data.path,
      screen: p.data.screen,
      channel: c.channel,
      referrer_host: c.host,
      country: h.get("cf-ipcountry"),
      region: h.get("cf-region-code"),
      city: city ? decodeURIComponent(city) : null,
      device: ua.device,
      browser: ua.browser,
      os: ua.os,
    },
    evs: p.data.events,
  });
  return new Response(null, { status: error ? 500 : 204 });
}
