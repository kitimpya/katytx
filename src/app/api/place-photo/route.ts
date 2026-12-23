import { z } from "zod";
import { livePhoto } from "@/lib/google-places";
import { allow } from "@/lib/limit";
const none = (status = 204) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
export async function GET(req: Request) {
  const id = z.uuid().safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return none(400);
  const from = req.headers.get("sec-fetch-site");
  // Search engines and other sites must not use up the monthly amount.
  if (
    from !== "same-origin" ||
    /bot|crawl|spider|slurp|preview|lighthouse/i.test(req.headers.get("user-agent") ?? "bot")
  )
    return none();
  if (!(await allow("place-photo", 40, 3600))) return none();
  const p = await livePhoto(id.data).catch(() => null);
  return p ? Response.json(p, { headers: { "Cache-Control": "no-store" } }) : none();
}
