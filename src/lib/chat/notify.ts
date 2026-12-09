import type { Notify, Unread } from "./types";

// What a channel's setting lets through. The counts underneath are always
// the real ones; this decides which of them raise a badge.
//
// - Everything: the unread count, mentions and thread replies.
// - Mentions only: just messages that mention you by name.
// - Muted: the same on the channel's own row, so a direct mention is never
//   lost, but nothing from it reaches the club switcher or the way back.
export function badges(unread: Unread | undefined) {
  const notify: Notify = unread?.notify ?? "all";
  const all = notify === "all";
  return {
    notify,
    count: all ? (unread?.count ?? 0) : 0,
    threads: all ? (unread?.threads ?? 0) : 0,
    mentions: unread?.mentions ?? 0,
    // Whether the channel can light anything beyond its own row.
    carries: notify !== "muted",
  };
}

export const NOTIFY_CHOICES: {
  value: Notify;
  label: string;
  detail: string;
}[] = [
  {
    value: "all",
    label: "Everything",
    detail: "A count for every new message, and replies in your threads.",
  },
  {
    value: "mentions",
    label: "Mentions only",
    detail: "A badge only when someone mentions you by name.",
  },
  {
    value: "muted",
    label: "Muted",
    detail:
      "Nothing on the club or the way back. A mention of you still shows beside the channel.",
  },
];
