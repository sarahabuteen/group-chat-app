import type { LinkPreview } from "@/lib/chat/types";
import { toLinkPreview } from "@/lib/chat/links";
import type { AdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { fetchPage } from "./fetch-page";
import { parsePreview } from "./parse";

// How long a fetched page is believed. A page with nothing to show is
// asked again sooner: it may have been down, or not written yet.
const KEEP_PREVIEW = 7 * 24 * 60 * 60_000;
const KEEP_NOTHING = 60 * 60_000;
// A fetch takes five seconds at most; one marked as under way for longer
// than this never finished.
const KEEP_PENDING = 15_000;
// Pages one person can make the server fetch in an hour. Links already
// fetched don't count: they cost nothing.
const FETCHES_PER_HOUR = 30;

// How long the cache keeps an address at all. Past this it's deleted by
// the daily ping, so the list of what's been shared doesn't grow forever.
export const FORGET_AFTER = 30 * 24 * 60 * 60_000;

export async function fetchPreview(link: string) {
  const page = await fetchPage(link);
  return page && parsePreview(link, page.url, page.html, page.charset);
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// The preview for a link: from the cache if it's there, fetched if not.
export async function previewFor(
  admin: AdminClient,
  link: string,
  profileId: string,
): Promise<LinkPreview | null> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data: cached } = await admin
      .from("link_previews")
      .select("status, preview, fetched_at")
      .eq("url", link)
      .maybeSingle();
    if (!cached) break;
    const age = Date.now() - new Date(cached.fetched_at).getTime();
    const kept =
      (cached.status === "ok" && age < KEEP_PREVIEW) ||
      (cached.status === "none" && age < KEEP_NOTHING);
    if (kept) {
      console.info(`[preview] already fetched: ${new URL(link).host}`);
      return cached.status === "ok" ? toLinkPreview(cached.preview) : null;
    }
    // Someone else's message is fetching the same page: wait for theirs.
    if (cached.status === "pending" && age < KEEP_PENDING) await wait(1000);
    else break;
  }

  const hourAgo = new Date(Date.now() - 60 * 60_000).toISOString();
  const { count, error } = await admin
    .from("link_previews")
    .select("url", { count: "exact", head: true })
    .eq("requested_by", profileId)
    .gt("fetched_at", hourAgo);
  if (error || (count ?? 0) >= FETCHES_PER_HOUR) return null;

  // Marked before fetching, so it counts toward the limit at once.
  const claim = await admin.from("link_previews").upsert({
    url: link,
    status: "pending",
    preview: null,
    requested_by: profileId,
    fetched_at: new Date().toISOString(),
  });
  if (claim.error) return null;

  const preview = await fetchPreview(link).catch(() => null);
  await admin
    .from("link_previews")
    .update({
      status: preview ? "ok" : "none",
      preview: preview as Json,
      fetched_at: new Date().toISOString(),
    })
    .eq("url", link);
  return preview;
}
