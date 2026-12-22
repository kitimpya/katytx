import { z } from "zod";
import { userDb } from "@/lib/supabase/server";
export async function GET() {
  const db = await userDb(),
    {
      data: { user },
    } = await db.auth.getUser();
  if (!user) return Response.json([], { status: 401 });
  const { data } = await db.from("favorites").select("item_id").limit(1000);
  return Response.json(
    (data ?? []).map((x) => x.item_id),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
const B = z.object({ type: z.enum(["business", "restaurant", "attraction", "event"]), id: z.uuid(), on: z.boolean() });
export async function POST(req: Request) {
  const db = await userDb(),
    {
      data: { user },
    } = await db.auth.getUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const p = B.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const k = { user_id: user.id, item_type: p.data.type, item_id: p.data.id };
  const { error } = p.data.on
    ? await db.from("favorites").upsert(k, { onConflict: "user_id,item_type,item_id", ignoreDuplicates: true })
    : await db.from("favorites").delete().match(k);
  return error ? Response.json({ error: error.message }, { status: 400 }) : Response.json({ ok: true });
}
