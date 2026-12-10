import sample from "../../../data/sample-clubs.json";
import { toLinkPreview } from "@/lib/chat/links";
import script from "../../../data/guest-script.json";
import type {
  Channel,
  Meetup,
  Message,
  Photo,
  Presence,
} from "@/lib/chat/types";
import type { GuestData, ScriptEvent } from "./types";

// Runs on the server only (the route that serves the guest data). The
// sample files hold things a guest must never receive, so they're never
// imported by anything that reaches the browser.

type RawMessage = {
  id: string;
  channelId?: string;
  // A message in a DM has this in place of a channel id.
  conversationId?: string;
  authorId: string;
  parentId?: string | null;
  body: string;
  createdAt: string;
  editedAt?: string | null;
  reactions?: { emoji: string; userIds: string[] }[];
  linkPreview?: unknown;
  attachments?: {
    type: string;
    url: string;
    width: number;
    height: number;
    alt: string;
  }[];
};

// The widest a photo is drawn in a message, on a screen with two pixels
// to the point.
const INLINE_WIDTH = 720;

// The sample photos' host makes any size asked for in the address. In a
// message they're shown at a third of their size, so ask for that: the
// full one is for the viewer.
function smaller(address: string, width: number, height: number) {
  const url = new URL(address);
  if (url.hostname !== "images.unsplash.com" || width <= INLINE_WIDTH)
    return undefined;
  if (!url.searchParams.has("w") || !url.searchParams.has("h"))
    return undefined;
  url.searchParams.set("w", String(INLINE_WIDTH));
  url.searchParams.set(
    "h",
    String(Math.round((INLINE_WIDTH * height) / width)),
  );
  return url.href;
}

// The photo on screen when the guest arrives: the newest one in the
// channel they land in. The page asks for it before the app's code has
// loaded, since it's the biggest thing they're waiting to see.
export function arrivalPhoto() {
  const newest = (sample.messages as RawMessage[])
    .filter((m) => m.channelId === script.startChannelId && !m.parentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .find((m) => toPhoto(m.attachments));
  const photo = newest && toPhoto(newest.attachments);
  return photo ? (photo.small ?? photo.url) : undefined;
}

// A message's photo: the sample data's first image attachment.
function toPhoto(attachments: RawMessage["attachments"]): Photo | null {
  const image = attachments?.find((a) => a.type === "image");
  return image
    ? {
        url: image.url,
        small: smaller(image.url, image.width, image.height),
        width: image.width,
        height: image.height,
        alt: image.alt,
      }
    : null;
}

type RawEvent = {
  at: number;
  type: string;
  userId?: string;
  messageId?: string;
  emoji?: string;
  meetupId?: string;
  going?: boolean;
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
  // The guest's DMs with people. Its DMs with agents wait for the agent,
  // and nobody else's DMs ever leave the server.
  const dms = sample.directMessages.filter(
    (dm) =>
      dm.participantIds.includes(guestId) &&
      !dm.participantIds.some((id) => agents.has(id)),
  );
  const visibleIds = new Set([...visible, ...dms].map((c) => c.id));
  // A DM is a channel here, as it is for members.
  const placeOf = (m: { channelId?: string; conversationId?: string }) =>
    m.channelId ?? m.conversationId;

  const messages = (sample.messages as RawMessage[])
    .filter(
      (m) =>
        visibleIds.has(placeOf(m) ?? "") &&
        !agents.has(m.authorId) &&
        !mentionsAgent(m.body),
    )
    .map((m): Message => ({
      id: m.id,
      channelId: placeOf(m)!,
      authorId: m.authorId,
      parentId: m.parentId ?? null,
      body: m.body,
      clientId: m.id,
      createdAt: iso(m.createdAt),
      editedAt: m.editedAt ? iso(m.editedAt) : null,
      // People's only: an agent's reaction waits for the agent.
      reactions: (m.reactions ?? [])
        .map((r) => ({
          emoji: r.emoji,
          profileIds: r.userIds.filter((id) => !agents.has(id)),
        }))
        .filter((r) => r.profileIds.length > 0),
      photo: toPhoto(m.attachments),
      linkPreview: toLinkPreview(m.linkPreview),
    }));
  // Where each message is, to place a scripted reaction.
  const channelOf = new Map(messages.map((m) => [m.id, m.channelId]));
  for (const e of script.events as RawEvent[])
    if (e.message?.channelId && visibleIds.has(e.message.channelId))
      channelOf.set(e.message.id, e.message.channelId);

  // Only the meet-ups of channels the guest is in, and only people going.
  const meetups = sample.meetups
    .filter((m) => visibleIds.has(m.channelId))
    .map((m): Meetup => ({
      id: m.id,
      channelId: m.channelId,
      title: m.title,
      place: m.place,
      measure: m.measure,
      startsAt: iso(m.startsAt),
      timeZone: m.timeZone,
      organizerId: m.organizerId,
      goingIds: m.goingIds.filter((id) => !agents.has(id)),
      canceledReason: m.canceledReason,
    }));
  const meetupIds = new Set(meetups.map((m) => m.id));

  return {
    now: iso(sample.now),
    me: {
      id: guestId,
      displayName: sample.guest.displayName,
      avatarSeed: sample.guest.avatarSeed,
      avatarUrl: null,
    },
    profiles: [sample.guest, ...people].map((u) => ({
      id: u.id,
      displayName: u.displayName,
      avatarSeed: "avatarSeed" in u ? (u.avatarSeed as string) : u.id,
      avatarUrl: null,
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
    channels: visible
      .map((channel): Channel => ({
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
        isDm: false,
        // Worked out in the browser, once the times have been moved.
        lastMessageAt: null,
      }))
      .concat(
        dms.map((dm): Channel => ({
          id: dm.id,
          clubId: dm.clubId,
          name: "",
          topic: null,
          isPrivate: true,
          isMember: true,
          memberIds: dm.participantIds.filter((id) => id !== guestId),
          creatorId: null,
          isDm: true,
          lastMessageAt: null,
        })),
      ),
    hiddenChannelIds: allChannels
      .filter((c) => !visibleIds.has(c.id))
      .map((c) => c.id),
    lastReadAt: Object.fromEntries(
      (
        sample.readState as {
          userId: string;
          channelId?: string;
          conversationId?: string;
          lastReadAt: string;
        }[]
      )
        .filter((r) => r.userId === guestId && visibleIds.has(placeOf(r) ?? ""))
        .map((r) => [placeOf(r), iso(r.lastReadAt)]),
    ),
    messages,
    meetups,
    script: (script.events as RawEvent[])
      .filter(
        (e) =>
          !agents.has(e.userId ?? "") &&
          !agents.has(e.message?.authorId ?? "") &&
          !mentionsAgent(e.message?.body ?? ""),
      )
      .flatMap((e) => toScriptEvent(e, visibleIds, channelOf, meetupIds))
      // In the order they play: the player takes them one after another.
      .sort((a, b) => a.at - b.at),
  };
}

// The script's event types the app can show: all but the agent's, which
// belongs to a feature this app doesn't have. Anything in a channel the
// guest isn't in is skipped too.
function toScriptEvent(
  e: RawEvent,
  visibleIds: Set<string>,
  channelOf: Map<string, string>,
  meetupIds: Set<string>,
): ScriptEvent[] {
  if (e.type === "rsvp" && e.userId && e.meetupId && meetupIds.has(e.meetupId))
    return [
      {
        at: e.at,
        event: {
          type: "rsvp",
          meetupId: e.meetupId,
          profileId: e.userId,
          going: e.going !== false,
        },
      },
    ];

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

  if (
    e.type === "typing" &&
    e.userId &&
    e.channelId &&
    visibleIds.has(e.channelId)
  )
    return [
      {
        at: e.at,
        event: {
          type: "typing",
          channelId: e.channelId,
          parentId: e.parentId ?? null,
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
            reactions: [],
            photo: toPhoto(e.message.attachments),
            linkPreview: toLinkPreview(e.message.linkPreview),
          },
        },
      },
    ];

  // Only on a message the guest has been sent.
  const channelId = channelOf.get(e.messageId ?? "");
  if (e.type === "reaction" && e.userId && e.emoji && e.messageId && channelId)
    return [
      {
        at: e.at,
        event: {
          type: "reaction",
          channelId,
          messageId: e.messageId,
          emoji: e.emoji,
          profileId: e.userId,
          on: true,
        },
      },
    ];

  return [];
}
