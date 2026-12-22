import { revalidatePath } from "next/cache";
/** Called once by scripts/start.mjs when the server starts: the pages made during the build had no database yet. */
export async function POST(req: Request) {
  const k = process.env.START_TOKEN;
  if (!k || req.headers.get("x-start-token") !== k) return new Response(null, { status: 404 });
  revalidatePath("/", "layout");
  return new Response("ok");
}
