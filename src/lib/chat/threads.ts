import type { Message } from "./types";

// What a channel shows of a thread, on the message it hangs from.
export type ThreadSummary = {
  // Confirmed replies only: one still sending isn't counted yet.
  count: number;
  lastReplyAt: string;
  // The first few people to reply, for their faces.
  replierIds: string[];
  // Everything up to here has been read by this person.
  seen: string;
  // Replies from other people since then. Zero for anyone who isn't in the
  // thread.
  unread: number;
};

const FACES = 3;

// Every thread among a channel's messages, by the id of the message it
// hangs from. A reply is always newer than its parent, and history loads
// newest first, so a parent that's here has all its replies here too.
//
// You're in a thread if you wrote its parent, replied, or were mentioned
// in it. You've read it up to where you marked it or your own latest
// reply, whichever is later. The database counts the same way
// (unread_counts, in supabase/migrations).
export function summarizeThreads(
  messages: Message[],
  myId: string | undefined,
  reads: Record<string, string>,
): Map<string, ThreadSummary> {
  const replies = new Map<string, Message[]>();
  for (const message of messages) {
    if (!message.parentId || message.status) continue;
    const list = replies.get(message.parentId);
    if (list) list.push(message);
    else replies.set(message.parentId, [message]);
  }

  const mention = `<@${myId}>`;
  const summaries = new Map<string, ThreadSummary>();
  for (const parent of messages) {
    const thread = replies.get(parent.id);
    if (!thread) continue;
    const mine = thread.filter((m) => m.authorId === myId);
    const seen = [reads[parent.id] ?? "", mine.at(-1)?.createdAt ?? ""]
      .sort()
      .at(-1)!;
    const involved =
      parent.authorId === myId ||
      mine.length > 0 ||
      parent.body.includes(mention) ||
      thread.some((m) => m.body.includes(mention));
    summaries.set(parent.id, {
      count: thread.length,
      lastReplyAt: thread.at(-1)!.createdAt,
      replierIds: [...new Set(thread.map((m) => m.authorId))].slice(0, FACES),
      seen,
      unread: involved
        ? thread.filter((m) => m.authorId !== myId && m.createdAt > seen).length
        : 0,
    });
  }
  return summaries;
}
