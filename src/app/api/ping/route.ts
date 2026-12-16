import { FORGET_AFTER } from "@/lib/preview/preview";
import { createAdminClient } from "@/lib/supabase/admin";

// The daily visit that keeps the database awake: Supabase pauses a free
// project after a week with no activity, and a paused database is a dead
// link. Vercel's cron calls this (vercel.json) with the secret below, so
// nobody else can. While it's there it clears old entries from the link
// preview cache, which is a real query and not a cached page.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return new Response(null, { status: 401 });

  const admin = createAdminClient();
  if (!admin) return new Response(null, { status: 503 });

  const { error, count } = await admin
    .from("link_previews")
    .delete({ count: "exact" })
    .lt("fetched_at", new Date(Date.now() - FORGET_AFTER).toISOString());
  if (error) {
    console.error("[ping] the database didn't answer", error.message);
    return new Response(null, { status: 500 });
  }
  console.info(`[ping] database reached, ${count ?? 0} old previews cleared`);
  return Response.json({ ok: true });
}
