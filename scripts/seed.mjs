// Prints SQL that seeds a development database from data/sample-clubs.json:
// Lockside Runners, its people, two channels and their messages.
//
//   node scripts/seed.mjs > /tmp/seed.sql
//   npx supabase db query --remote -f /tmp/seed.sql
//
// Safe to run twice: ids are derived from the sample ids, and existing rows
// are left alone. See data/README.md, "For development and testing".

import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

const CLUB_ID = "club_run";
const CHANNEL_IDS = ["ch_run_thursday_run", "ch_run_race_day"];

const data = JSON.parse(
  readFileSync(new URL("../data/sample-clubs.json", import.meta.url), "utf8"),
);

// A stable uuid for each sample id, so mentions can point at real rows.
function uuid(sampleId) {
  const hash = createHash("sha1").update(`usuals-seed:${sampleId}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const text = (value) =>
  value == null ? "null" : `'${String(value).replace(/'/g, "''")}'`;

// Shift by whole days, to the latest day that keeps the data's "now" in the
// past: clock times and weekdays in the messages stay true.
const DAY = 24 * 60 * 60 * 1000;
const shift = Math.floor((Date.now() - Date.parse(data.now)) / DAY) * DAY;
const time = (iso) =>
  iso ? text(new Date(Date.parse(iso) + shift).toISOString()) : "null";

const club = data.clubs.find((c) => c.id === CLUB_ID);
const users = new Map(data.users.map((u) => [u.id, u]));

// People only: no guest (it has no account here) and no agent (a differentiator).
const isPerson = (id) => users.has(id) && !users.get(id).isAgent;
const members = club.members.filter((m) => isPerson(m.userId));
const channels = club.channels.filter((c) => CHANNEL_IDS.includes(c.id));
const channelIds = new Set(channels.map((c) => c.id));

// Mentions become tokens that carry database ids. A token for something that
// isn't seeded (the guest, an agent, another channel) drops its message.
const known = new Set([...members.map((m) => m.userId), ...channelIds]);
const TOKEN = /<([@#])([a-z0-9_]+)>/g;
const mentionsUnknown = (body) =>
  [...body.matchAll(TOKEN)].some(([, , id]) => !known.has(id));
const rewrite = (body) =>
  body.replace(TOKEN, (_, sigil, id) => `<${sigil}${uuid(id)}>`);

const kept = new Set();
const messages = data.messages
  .filter((m) => channelIds.has(m.channelId) && isPerson(m.authorId))
  .filter((m) => !mentionsUnknown(m.body))
  .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  // A reply goes only if its parent did.
  .filter((m) => (!m.parentId || kept.has(m.parentId)) && kept.add(m.id));

const sql = [];

sql.push(
  `insert into public.profiles (id, display_name, avatar_seed) values\n${members
    .map(({ userId }) => {
      const user = users.get(userId);
      return `  (${text(uuid(userId))}, ${text(user.displayName)}, ${text(user.avatarSeed)})`;
    })
    .join(",\n")}\non conflict (id) do nothing;`,
);

// The sample invite codes are public, so make a new one.
sql.push(
  `insert into public.clubs (id, name, description, crest, color_pair, club_color, accent_color, owner_id, invite_code) values\n  (${[
    text(uuid(club.id)),
    text(club.name),
    text(club.description),
    text(club.crest),
    text(club.colors.pair),
    text(club.colors.club),
    text(club.colors.accent),
    text(uuid(club.ownerId)),
    text(randomBytes(9).toString("base64url")),
  ].join(", ")})\non conflict (id) do nothing;`,
);

sql.push(
  `insert into public.club_members (club_id, profile_id, role) values\n${members
    .map(
      (m) =>
        `  (${text(uuid(club.id))}, ${text(uuid(m.userId))}, ${text(m.role)})`,
    )
    .join(",\n")}\non conflict do nothing;`,
);

sql.push(
  `insert into public.channels (id, club_id, name, topic, is_private, creator_id) values\n${channels
    .map(
      (c) =>
        `  (${[
          text(uuid(c.id)),
          text(uuid(club.id)),
          text(c.name),
          text(c.topic),
          c.isPrivate,
          text(uuid(c.creatorId)),
        ].join(", ")})`,
    )
    .join(",\n")}\non conflict (id) do nothing;`,
);

sql.push(
  `insert into public.channel_members (channel_id, profile_id) values\n${channels
    .flatMap((c) =>
      c.memberIds
        .filter(isPerson)
        .map((id) => `  (${text(uuid(c.id))}, ${text(uuid(id))})`),
    )
    .join(",\n")}\non conflict do nothing;`,
);

sql.push(
  `insert into public.messages (id, channel_id, author_id, parent_id, body, client_id, created_at, edited_at) values\n${messages
    .map(
      (m) =>
        `  (${[
          text(uuid(m.id)),
          text(uuid(m.channelId)),
          text(uuid(m.authorId)),
          m.parentId ? text(uuid(m.parentId)) : "null",
          text(rewrite(m.body)),
          text(uuid(`client:${m.id}`)),
          time(m.createdAt),
          time(m.editedAt),
        ].join(", ")})`,
    )
    .join(",\n")}\non conflict (id) do nothing;`,
);

console.log(`begin;\n\n${sql.join("\n\n")}\n\ncommit;`);
