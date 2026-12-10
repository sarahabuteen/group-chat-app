import { after } from "next/server";
import { firstLink } from "@/lib/chat/links";
import { previewFor } from "@/lib/preview/preview";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// Room for the five-second fetch and the waiting around it.
export const maxDuration = 20;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// A preview is asked for as the message is sent, not long afterwards.
const RECENT = 5 * 60_000;

// Asks for the preview of a message just sent. The browser sends only
// the message's id: which page to fetch is read from the message itself,
// as its author, so nobody can make the server fetch an address they
// didn't post, or change what someone else's message shows.
export async function POST(request: Request) {
  const admin = createAdminClient();
  // Without the secret key there are no previews: links stay links.
  if (!admin) return new Response(null, { status: 503 });

  const { messageId } = await request.json().catch(() => ({}));
  if (typeof messageId !== "string" || !UUID.test(messageId))
    return new Response(null, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });

  // Read as the person asking, so row-level security decides what's seen.
  const [{ data: profile }, { data: message }] = await Promise.all([
    supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("messages")
      .select("id, author_id, body, link_preview, created_at")
      .eq("id", messageId)
      .maybeSingle(),
  ]);
  if (
    !profile ||
    !message ||
    message.author_id !== profile.id ||
    message.link_preview !== null ||
    Date.now() - new Date(message.created_at).getTime() > RECENT
  )
    return new Response(null, { status: 404 });

  const link = firstLink(message.body);
  if (!link) return new Response(null, { status: 204 });

  // The answer goes back now; the page is fetched after it. Saving the
  // preview on the message is what sends it to everyone in the channel.
  after(async () => {
    const preview = await previewFor(admin, link, profile.id);
    if (preview)
      await admin
        .from("messages")
        .update({ link_preview: preview as Json })
        .eq("id", message.id)
        .is("link_preview", null);
  });
  return new Response(null, { status: 202 });
}
