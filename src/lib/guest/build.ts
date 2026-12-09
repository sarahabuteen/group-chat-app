import sample from "../../../data/sample-clubs.json";
import script from "../../../data/guest-script.json";
import type { Message, Presence } from "@/lib/chat/types";
import type { GuestData, ScriptEvent } from "./types";

// Runs on the server only (the route that serves the guest data). The
// sample files hold things a guest must never receive, so they're never
// imported by anything that reaches the browser.

// Stage 1 plays the start of the script: someone comes online, types, and
// a message lands (spec/milestones.md). Raise this as features arrive.
const SCRIPT_EVENTS = 3;

type RawMessage = {
  id: string;
  channelId?: string;
  authorId: string;
  parentId?: string | null;
  body: string;
  createdAt: string;
  editedAt?: string | null;
};

type RawEvent = {
  at: number;
  type: string;
  userId?: string;
  presence?: string;
  channelId?: string;
  parentId?: string;
  seconds?: number;
  message?: Omit<RawMessage, "createdAt">;
};

const iso = (value: string) => new Date(value).toISOString();

export function buildGuestData(): GuestData {
  const guestId = sample.guest.id;
  // Agents belong to a differentiator that isn't built: leave out them and
  // everything of theirs (data/README.md).
  const agents = new Set(
    sample.users.filter((u) => "isAgent" in u && u.isAgent).map((u) => u.id),
  );
  const people = sample.users.filter((u) => !agents.has(u.id));
  const mentionsAgent = (body: string) =>
    [...agents].some((id) => body.includes(`<@${id}>`));

  const allChannels = sample.clubs.flatMap((club) =>
    club.channels.map((channel) => ({ ...channel, clubId: club.id })),
  );
  const visible = allChannels.filter((c) => c.memberIds.includes(guestId));
  const visibleIds = new Set(visible.map((c) => c.id));

  const messages = (sample.messages as RawMessage[])
    .filter(
      (m) =>
        m.channelId !== undefined &&
        visibleIds.has(m.channelId) &&
        !agents.has(m.authorId) &&
        !mentionsAgent(m.body),
    )
    .map((m): Message => ({
      id: m.id,
      channelId: m.channelId!,
      authorId: m.authorId,
      parentId: m.parentId ?? null,
      body: m.body,
      clientId: m.id,
      createdAt: iso(m.createdAt),
      editedAt: m.editedAt ? iso(m.editedAt) : null,
    }));

  return {
    now: iso(sample.now),
    me: {
      id: guestId,
      displayName: sample.guest.displayName,
      avatarSeed: sample.guest.avatarSeed,
    },
    profiles: [sample.guest, ...people].map((u) => ({
      id: u.id,
      displayName: u.displayName,
      avatarSeed: "avatarSeed" in u ? (u.avatarSeed as string) : u.id,
    })),
    presence: Object.fromEntries(
      people
        .filter((u) => u.presence !== "offline")
        .map((u) => [u.id, u.presence as Presence]),
    ),
    clubs: sample.clubs.map((club) => ({
      id: club.id,
      name: club.name,
      description: club.description,
      crest: club.crest,
      colors: club.colors,
      ownerId: club.ownerId,
      // The sample invite codes are public, and guests can't invite.
      inviteCode: "",
      // People only: the guest and the club's agent aren't counted.
      memberIds: club.members
        .map((m) => m.userId)
        .filter((id) => id !== guestId && !agents.has(id)),
    })),
    channels: visible.map((channel) => ({
      id: channel.id,
      clubId: channel.clubId,
      name: channel.name,
      topic: channel.topic,
      isPrivate: channel.isPrivate,
      isMember: true,
      // People only, as for the club.
      memberIds: channel.memberIds.filter(
        (id) => id !== guestId && !agents.has(id),
      ),
      creatorId: channel.creatorId,
    })),
    hiddenChannelIds: allChannels
      .filter((c) => !visibleIds.has(c.id))
      .map((c) => c.id),
    lastReadAt: Object.fromEntries(
      // Rows for DMs carry a conversationId instead, and wait for DMs.
      (
        sample.readState as {
          userId: string;
          channelId?: string;
          lastReadAt: string;
        }[]
      )
        .filter(
          (r) =>
            r.userId === guestId &&
            r.channelId !== undefined &&
            visibleIds.has(r.channelId),
        )
        .map((r) => [r.channelId, iso(r.lastReadAt)]),
    ),
    messages,
    script: (script.events as RawEvent[])
      .filter(
        (e) =>
          !agents.has(e.userId ?? "") &&
          !agents.has(e.message?.authorId ?? "") &&
          !mentionsAgent(e.message?.body ?? ""),
      )
      .slice(0, SCRIPT_EVENTS)
      .flatMap((e) => toScriptEvent(e, visibleIds)),
  };
}

// The script's event types the app can show so far. The rest are skipped,
// as is anything in a channel the guest isn't in.
function toScriptEvent(e: RawEvent, visibleIds: Set<string>): ScriptEvent[] {
  if (e.type === "presence" && e.userId && e.presence)
    return [
      {
        at: e.at,
        event: {
          type: "presence",
          profileId: e.userId,
          presence: e.presence as Presence,
        },
      },
    ];

  // Typing inside a thread waits for threads (stage 4).
  if (
    e.type === "typing" &&
    e.userId &&
    e.channelId &&
    !e.parentId &&
    visibleIds.has(e.channelId)
  )
    return [
      {
        at: e.at,
        event: {
          type: "typing",
          channelId: e.channelId,
          profileId: e.userId,
          seconds: e.seconds ?? 0,
        },
      },
    ];

  if (
    e.type === "message" &&
    e.message?.channelId &&
    visibleIds.has(e.message.channelId)
  )
    return [
      {
        at: e.at,
        event: {
          type: "message",
          message: {
            id: e.message.id,
            channelId: e.message.channelId,
            authorId: e.message.authorId,
            parentId: e.message.parentId ?? null,
            body: e.message.body,
            clientId: e.message.id,
            editedAt: null,
          },
        },
      },
    ];

  return [];
}
