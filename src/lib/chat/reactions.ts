import type { Reaction } from "./types";

// A message's reactions with one person's emoji added or taken back. Doing
// either twice changes nothing, so an echo of your own reaction is harmless.
export function withReaction(
  reactions: Reaction[],
  emoji: string,
  profileId: string,
  on: boolean,
): Reaction[] {
  const group = reactions.find((r) => r.emoji === emoji);
  if (on) {
    if (!group) return [...reactions, { emoji, profileIds: [profileId] }];
    if (group.profileIds.includes(profileId)) return reactions;
    return reactions.map((r) =>
      r === group ? { emoji, profileIds: [...r.profileIds, profileId] } : r,
    );
  }
  if (!group?.profileIds.includes(profileId)) return reactions;
  return reactions
    .map((r) =>
      r === group
        ? { emoji, profileIds: r.profileIds.filter((id) => id !== profileId) }
        : r,
    )
    .filter((r) => r.profileIds.length > 0);
}

// Rows from the database, grouped the way the app shows them.
export function groupReactions(
  rows: { emoji: string; profile_id: string; created_at: string }[],
): Reaction[] {
  return [...rows]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .reduce<Reaction[]>(
      (groups, row) => withReaction(groups, row.emoji, row.profile_id, true),
      [],
    );
}
