import { createClient } from "@/lib/supabase/client";
import { firstLink, toLinkPreview } from "./links";
import type { Tables } from "@/lib/supabase/database.types";
import { groupReactions } from "./reactions";
import { TYPING_SECONDS } from "./store";
import { PAGE_SIZE } from "./types";
import type {
  Channel,
  Club,
  Connection,
  DataSource,
  LiveHandlers,
  Meetup,
  Message,
  Notify,
  Presence,
  Profile,
  Unread,
} from "./types";

// The most a catch-up fetches before giving up and reloading the channel.
const CATCH_UP_LIMIT = 100;
const UNIQUE_VIOLATION = "23505";
// A send with no answer after this long counts as failed. It may still have
// arrived: the retry carries the same client id, so it can't arrive twice.
const SEND_TIMEOUT = 10_000;

// One timestamp format everywhere, so messages sort as strings.
const iso = (value: string) => new Date(value).toISOString();

const AVATARS = "avatars";
const PHOTOS = "photos";
const PHOTO_URL_SECONDS = 60 * 60;
const PHOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

// A message with its reactions, in one query.
const WITH_REACTIONS = "*, reactions(profile_id, emoji, created_at)";
type ReactionRow = Pick<
  Tables<"reactions">,
  "profile_id" | "emoji" | "created_at"
>;

// A message new enough to arrive live has no reactions yet.
const toMessage = (
  row: Tables<"messages"> & { reactions?: ReactionRow[] },
): Message => ({
  id: row.id,
  channelId: row.channel_id,
  authorId: row.author_id,
  parentId: row.parent_id,
  body: row.body,
  clientId: row.client_id,
  createdAt: iso(row.created_at),
  editedAt: row.edited_at ? iso(row.edited_at) : null,
  reactions: groupReactions(row.reactions ?? []),
  photo:
    row.photo_path && row.photo_width && row.photo_height
      ? {
          path: row.photo_path,
          width: row.photo_width,
          height: row.photo_height,
          alt: row.photo_alt ?? "",
        }
      : null,
  linkPreview: toLinkPreview(row.link_preview),
});

// Asks the server to fetch the page a message links to. Nothing waits on
// it: the preview arrives like any other change to the channel, and a
// message without one is still a message.
function askForPreview(message: Message) {
  if (message.linkPreview || !firstLink(message.body)) return;
  void fetch("/api/previews", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messageId: message.id }),
    keepalive: true,
  }).catch(() => {});
}

function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error || result.data === null)
    throw result.error ?? new Error("No data");
  return result.data;
}

// The members' source. Every read and write goes through row-level
// security, so it only ever returns what this person is allowed to see.
// How long someone can be out of sight before they're called offline: long
// enough for a dropped connection to come back.
const OFFLINE_GRACE = 30_000;

export function createSupabaseSource(): DataSource {
  const supabase = createClient();

  const toProfile = (
    row: Pick<
      Tables<"profiles">,
      "id" | "display_name" | "avatar_seed" | "avatar_path"
    >,
  ): Profile => ({
    id: row.id,
    displayName: row.display_name,
    avatarSeed: row.avatar_seed,
    // The bucket is public, so this is a plain address, with no request.
    avatarUrl: row.avatar_path
      ? supabase.storage.from(AVATARS).getPublicUrl(row.avatar_path).data
          .publicUrl
      : null,
  });
  async function loadUnread() {
    const rows = unwrap(await supabase.rpc("unread_counts"));
    return Object.fromEntries(
      rows.map((row): [string, Unread] => [
        row.channel_id,
        {
          lastReadAt: iso(row.last_read_at),
          count: row.unread,
          mentions: row.mentions,
          threads: row.threads,
          notify: row.notify as Notify,
        },
      ]),
    );
  }

  // The live topics in use, by channel id for a channel's and by name for
  // the rest, and whether each is joined.
  type Topic = ReturnType<typeof supabase.channel>;
  const topics = new Map<string, Topic>();
  const joined = new Map<string, boolean>();
  // Who each club's topic last said was around, and how.
  const online = new Map<string, Map<string, Presence>>();
  // People who've dropped out of sight, on their way to offline.
  const leaving = new Map<string, ReturnType<typeof setTimeout>>();
  // Whether this person has gone quiet: sent with their presence.
  let away = false;
  let live: LiveHandlers | null = null;
  let closed = true;
  let listening = false;
  let dropped = false;

  // Offline as soon as the browser says so (the socket can take half a
  // minute to notice); otherwise by whether every topic is joined.
  const publish = () => {
    if (closed) return;
    const states = [...joined.values()];
    const connection: Connection = !navigator.onLine
      ? "offline"
      : states.length > 0 && states.every(Boolean)
        ? "connected"
        : dropped
          ? "offline"
          : "connecting";
    live?.onConnection(connection);
  };
  // Passes on someone's presence. Offline waits out a grace period first,
  // so a reconnect (theirs or ours) doesn't flash anyone offline; being
  // seen again in that time calls it off.
  const report = (profileId: string, presence: Presence) => {
    clearTimeout(leaving.get(profileId));
    leaving.delete(profileId);
    if (presence !== "offline") {
      live?.onEvent({ type: "presence", profileId, presence });
      return;
    }
    leaving.set(
      profileId,
      setTimeout(() => {
        leaving.delete(profileId);
        // Still around in another club.
        for (const seen of online.values()) if (seen.has(profileId)) return;
        live?.onEvent({ type: "presence", profileId, presence: "offline" });
      }, OFFLINE_GRACE),
    );
  };
  // A topic we can't hear any more: everyone on it is unknown, and offline
  // unless they're heard from again in time.
  const lost = (seen: Map<string, Presence> | undefined) => {
    if (!seen) return;
    const ids = [...seen.keys()];
    seen.clear();
    for (const id of ids) report(id, "offline");
  };
  const wentOffline = () => {
    online.forEach(lost);
    publish();
  };

  return {
    async load() {
      const { data: auth } = await supabase.auth.getClaims();
      const userId = auth?.claims?.sub;
      if (!userId) throw new Error("Not signed in");

      const [profiles, clubs, clubMembers, channels, channelMembers] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id, user_id, display_name, avatar_seed, avatar_path"),
          supabase.from("clubs").select("*").order("created_at"),
          supabase.from("club_members").select("club_id, profile_id"),
          supabase.from("channels").select("*").order("name"),
          supabase.from("channel_members").select("channel_id, profile_id"),
        ]).then(
          (results) =>
            [
              unwrap(results[0]),
              unwrap(results[1]),
              unwrap(results[2]),
              unwrap(results[3]),
              unwrap(results[4]),
            ] as const,
        );

      const mine = profiles.find((p) => p.user_id === userId);
      if (!mine) throw new Error("No profile");

      // One row for every channel this person is in.
      const unread = await loadUnread();
      const joined = new Set(Object.keys(unread));

      return {
        me: toProfile(mine),
        profiles: profiles.map(toProfile),
        clubs: clubs.map((club): Club => ({
          id: club.id,
          name: club.name,
          description: club.description,
          crest: club.crest,
          colors: {
            pair: club.color_pair,
            club: club.club_color,
            accent: club.accent_color,
          },
          memberIds: clubMembers
            .filter((m) => m.club_id === club.id)
            .map((m) => m.profile_id),
          ownerId: club.owner_id,
          inviteCode: club.invite_code,
        })),
        channels: channels.map((channel): Channel => ({
          id: channel.id,
          clubId: channel.club_id,
          name: channel.name ?? "",
          topic: channel.topic,
          isPrivate: channel.is_private,
          isMember: joined.has(channel.id),
          memberIds: channelMembers
            .filter((m) => m.channel_id === channel.id)
            .map((m) => m.profile_id),
          creatorId: channel.creator_id,
          isDm: channel.is_dm,
          lastMessageAt: channel.last_message_at
            ? iso(channel.last_message_at)
            : null,
        })),
        // The newest meet-up in each channel is the one it shows.
        meetups: [
          ...new Map(
            unwrap(
              await supabase
                .from("meetups")
                .select("*, meetup_rsvps(profile_id, created_at)")
                .order("created_at"),
            ).map((row) => [row.channel_id, row]),
          ).values(),
        ].map((row): Meetup => ({
          id: row.id,
          channelId: row.channel_id,
          title: row.title,
          place: row.place,
          measure: row.measure,
          startsAt: iso(row.starts_at),
          timeZone: row.time_zone,
          organizerId: row.organizer_id,
          goingIds: [...row.meetup_rsvps]
            .sort((a, b) => a.created_at.localeCompare(b.created_at))
            .map((rsvp) => rsvp.profile_id),
          canceledReason: row.canceled_reason,
        })),
        unread,
        threadReads: Object.fromEntries(
          unwrap(
            await supabase
              .from("thread_reads")
              .select("parent_id, last_read_at")
              .eq("profile_id", mine.id),
          ).map((row) => [row.parent_id, iso(row.last_read_at)]),
        ),
      };
    },

    async loadMessages(channelId, before) {
      let query = supabase
        .from("messages")
        .select(WITH_REACTIONS)
        .eq("channel_id", channelId);
      // Strictly older than the cursor: an earlier time, or the same time
      // and a smaller id.
      if (before)
        query = query.or(
          `created_at.lt.${before.createdAt},and(created_at.eq.${before.createdAt},id.lt.${before.id})`,
        );
      // One more than a page, to know whether anything older is left.
      const rows = unwrap(
        await query
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(PAGE_SIZE + 1),
      );
      return {
        messages: rows.slice(0, PAGE_SIZE).map(toMessage).reverse(),
        hasMore: rows.length > PAGE_SIZE,
      };
    },

    async loadMessagesSince(channelId, since) {
      const rows = unwrap(
        await supabase
          .from("messages")
          .select(WITH_REACTIONS)
          .eq("channel_id", channelId)
          .gte("created_at", since)
          .order("created_at")
          .order("id")
          .limit(CATCH_UP_LIMIT + 1),
      );
      return rows.length > CATCH_UP_LIMIT ? null : rows.map(toMessage);
    },

    loadUnread,

    async markRead(channelId, lastReadAt) {
      unwrap(
        await supabase.rpc("mark_read", {
          channel: channelId,
          read_at: lastReadAt,
        }),
      );
    },

    async planMeetup(channelId, draft) {
      unwrap(
        await supabase.rpc("plan_meetup", {
          channel: channelId,
          title: draft.title,
          place: draft.place,
          measure: draft.measure,
          starts_at: draft.startsAt,
          time_zone: draft.timeZone,
        }),
      );
    },

    async updateMeetup(meetupId, draft) {
      const { error } = await supabase.rpc("update_meetup", {
        meetup: meetupId,
        title: draft.title,
        place: draft.place,
        measure: draft.measure,
        starts_at: draft.startsAt,
        time_zone: draft.timeZone,
      });
      if (error) throw error;
    },

    async cancelMeetup(meetupId, reason) {
      const { error } = await supabase.rpc("cancel_meetup", {
        meetup: meetupId,
        reason,
      });
      if (error) throw error;
    },

    async setRsvp({ id, channelId }, going, profileId) {
      const rsvps = supabase.from("meetup_rsvps");
      const { error } = going
        ? await rsvps.upsert(
            { meetup_id: id, channel_id: channelId, profile_id: profileId },
            { ignoreDuplicates: true },
          )
        : await rsvps.delete().eq("meetup_id", id).eq("profile_id", profileId);
      if (error) throw error;
    },

    // Straight to storage through a signed upload address, so a phone
    // photo never passes through the app's own server. XMLHttpRequest,
    // because fetch can't say how far an upload has got.
    async uploadPhoto(channelId, file, onProgress, signal) {
      const { data: auth } = await supabase.auth.getClaims();
      const userId = auth?.claims?.sub;
      if (!userId) throw new Error("Not signed in");
      const extension = PHOTO_EXTENSIONS[file.type] ?? "jpg";
      const path = `${channelId}/${userId}/${crypto.randomUUID()}.${extension}`;
      const { signedUrl } = unwrap(
        await supabase.storage.from(PHOTOS).createSignedUploadUrl(path),
      );
      signal.throwIfAborted();

      await new Promise<void>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("PUT", signedUrl);
        request.setRequestHeader("content-type", file.type);
        // A photo's file never changes: its name is its own.
        request.setRequestHeader("cache-control", "max-age=31536000");
        request.setRequestHeader("x-upsert", "false");
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) onProgress(event.loaded / event.total);
        };
        request.onload = () =>
          request.status >= 200 && request.status < 300
            ? resolve()
            : reject(new Error(`Upload failed (${request.status})`));
        request.onerror = () => reject(new Error("Upload failed"));
        request.ontimeout = () => reject(new Error("Upload timed out"));
        request.onabort = () =>
          reject(new DOMException("Upload stopped", "AbortError"));
        signal.addEventListener("abort", () => request.abort(), {
          once: true,
        });
        request.send(file);
      });
      return { path };
    },

    async removePhoto({ path }) {
      if (path) await supabase.storage.from(PHOTOS).remove([path]);
    },

    // Checked against the same rule as the channel's messages when it's
    // made, then good for an hour.
    async photoUrl(path) {
      return unwrap(
        await supabase.storage
          .from(PHOTOS)
          .createSignedUrl(path, PHOTO_URL_SECONDS),
      ).signedUrl;
    },

    async search(clubId, query) {
      return unwrap(
        await supabase.rpc("search_messages", { club: clubId, query }),
      ).map(toMessage);
    },

    async setNotify(channelId, notify) {
      const { error } = await supabase.rpc("set_channel_notify", {
        channel: channelId,
        level: notify,
      });
      if (error) throw error;
    },

    async markThreadRead(parentId, lastReadAt) {
      unwrap(
        await supabase.rpc("mark_thread_read", {
          parent: parentId,
          read_at: lastReadAt,
        }),
      );
    },

    async createClub({ name, description, crest, pair }) {
      return unwrap(
        await supabase.rpc("create_club", {
          name,
          description,
          crest,
          color_pair: pair,
        }),
      );
    },

    async loadInvite(code) {
      const [row] = unwrap(await supabase.rpc("club_invite", { code }));
      if (!row) return null;
      return {
        club: {
          id: row.id,
          name: row.name,
          description: row.description,
          crest: row.crest,
          colors: {
            pair: row.color_pair,
            club: row.club_color,
            accent: row.accent_color,
          },
        },
        members: row.members,
        joined: row.joined,
      };
    },

    async joinClub(code) {
      return unwrap(await supabase.rpc("join_club", { code }));
    },

    async leaveClub(clubId) {
      const { error } = await supabase.rpc("leave_club", { club: clubId });
      if (error) throw error;
    },

    async updateClub(clubId, { name, description, crest, pair }) {
      const { error } = await supabase.rpc("update_club", {
        club: clubId,
        name,
        description,
        crest,
        color_pair: pair,
      });
      if (error) throw error;
    },

    async setClubColors(clubId, colors) {
      const { error } = await supabase.rpc("set_club_colors", {
        club: clubId,
        color_pair: colors.pair,
        club_color: colors.club,
        accent_color: colors.accent,
      });
      if (error) throw error;
    },

    async deleteClub(clubId) {
      const { error } = await supabase.rpc("delete_club", { club: clubId });
      if (error) throw error;
    },

    async createChannel(clubId, { name, topic, isPrivate }) {
      return unwrap(
        await supabase.rpc("create_channel", {
          club: clubId,
          name,
          topic,
          is_private: isPrivate,
        }),
      );
    },

    async joinChannel(channelId) {
      const { error } = await supabase.rpc("join_channel", {
        channel: channelId,
      });
      if (error) throw error;
    },

    async leaveChannel(channelId) {
      const { error } = await supabase.rpc("leave_channel", {
        channel: channelId,
      });
      if (error) throw error;
    },

    async updateChannel(channelId, { name, topic }) {
      const { error } = await supabase.rpc("update_channel", {
        channel: channelId,
        name,
        topic,
      });
      if (error) throw error;
    },

    async addChannelMember(channelId, profileId) {
      const { error } = await supabase.rpc("add_channel_member", {
        channel: channelId,
        profile: profileId,
      });
      if (error) throw error;
    },

    async deleteChannel(channelId) {
      const { error } = await supabase.rpc("delete_channel", {
        channel: channelId,
      });
      if (error) throw error;
    },

    async updateProfile({ displayName, avatar }) {
      const { data: auth } = await supabase.auth.getClaims();
      const userId = auth?.claims?.sub;
      if (!userId) throw new Error("Not signed in");

      const patch: { display_name: string; avatar_path?: string | null } = {
        display_name: displayName,
      };
      if (avatar === null) patch.avatar_path = null;
      else if (avatar) {
        // A new name each time, so no browser shows the old picture.
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const { error } = await supabase.storage
          .from(AVATARS)
          .upload(path, avatar, {
            contentType: "image/jpeg",
            cacheControl: "31536000",
          });
        if (error) throw error;
        patch.avatar_path = path;
      }

      const { error } = await supabase
        .from("profiles")
        .update(patch)
        .eq("user_id", userId);
      if (error) throw error;

      // Clear out the pictures that are no longer used. If this fails,
      // the next change tries again.
      if (avatar !== undefined) {
        const { data: files } = await supabase.storage
          .from(AVATARS)
          .list(userId);
        const old = (files ?? [])
          .map((file) => `${userId}/${file.name}`)
          .filter((path) => path !== patch.avatar_path);
        if (old.length) await supabase.storage.from(AVATARS).remove(old);
      }
    },

    async openDm(clubId, profileId) {
      return unwrap(
        await supabase.rpc("open_dm", { club: clubId, other: profileId }),
      );
    },

    async loadReactions(channelId, since) {
      // Only the messages that have any.
      const rows = unwrap(
        await supabase
          .from("messages")
          .select("id, reactions!inner(profile_id, emoji, created_at)")
          .eq("channel_id", channelId)
          .gte("created_at", since),
      );
      return Object.fromEntries(
        rows.map((row) => [row.id, groupReactions(row.reactions)]),
      );
    },

    async setReaction({ channelId, messageId, emoji, on }, profileId) {
      const reactions = supabase.from("reactions");
      const { error } = on
        ? await reactions.upsert(
            {
              channel_id: channelId,
              message_id: messageId,
              profile_id: profileId,
              emoji,
            },
            { ignoreDuplicates: true },
          )
        : await reactions
            .delete()
            .eq("message_id", messageId)
            .eq("profile_id", profileId)
            .eq("emoji", emoji);
      if (error) throw error;
    },

    async sendMessage(
      { channelId, body, clientId, parentId, photo },
      authorId,
    ) {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          channel_id: channelId,
          author_id: authorId,
          body,
          client_id: clientId,
          parent_id: parentId,
          ...(photo?.path && {
            photo_path: photo.path,
            photo_width: photo.width,
            photo_height: photo.height,
            photo_alt: photo.alt || null,
          }),
        })
        .select()
        .abortSignal(AbortSignal.timeout(SEND_TIMEOUT))
        .single();

      // A retry of a send that did arrive: return the message it made.
      if (error?.code === UNIQUE_VIOLATION) {
        return toMessage(
          unwrap(
            await supabase
              .from("messages")
              .select(WITH_REACTIONS)
              .eq("author_id", authorId)
              .eq("client_id", clientId)
              .single(),
          ),
        );
      }
      const message = toMessage(unwrap({ data, error }));
      askForPreview(message);
      return message;
    },

    // One private topic per channel ('channel:<id>') carries its messages,
    // broadcast by the database, and typing, sent by clients. One per club
    // ('club:<id>') carries presence and news of the club. The database
    // checks membership when each one is joined (supabase/migrations).
    //
    // Called again with a newer snapshot, it keeps the topics that are
    // still wanted, leaves the ones that aren't and joins the new ones, so
    // joining a channel doesn't drop the connection to everything else.
    connect(snapshot, handlers) {
      live = handlers;
      closed = false;
      if (!listening) {
        listening = true;
        window.addEventListener("online", publish);
        window.addEventListener("offline", wentOffline);
      }

      const mine = `user:${snapshot.me.id}`;
      const wanted = new Set([
        mine,
        ...snapshot.clubs.map((club) => `club:${club.id}`),
        ...snapshot.channels.filter((c) => c.isMember).map((c) => c.id),
      ]);
      for (const [key, topic] of topics)
        if (!wanted.has(key)) {
          topics.delete(key);
          joined.delete(key);
          online.delete(key);
          void supabase.removeChannel(topic);
        }

      // Realtime needs the session's token before a private topic is joined.
      void supabase.realtime.setAuth().then(() => {
        // Stopped, or overtaken by a newer snapshot.
        if (closed || live !== handlers) return;

        // Joins a topic, and reports how it's doing for as long as it's the
        // one in use: a topic that has been left still says it closed.
        const join = (key: string, topic: Topic, onJoined?: () => void) => {
          joined.set(key, false);
          topics.set(key, topic);
          topic.subscribe((status) => {
            if (topics.get(key) !== topic) return;
            joined.set(key, status === "SUBSCRIBED");
            // A topic that closes, errors or times out; one that's still
            // joining for the first time is only "connecting".
            dropped = status !== "SUBSCRIBED";
            if (status === "SUBSCRIBED") onJoined?.();
            // Whoever's still there is reported again by the next sync.
            else lost(online.get(key));
            publish();
          });
        };

        for (const channel of snapshot.channels) {
          if (!channel.isMember || topics.has(channel.id)) continue;
          join(
            channel.id,
            supabase
              .channel(`channel:${channel.id}`, { config: { private: true } })
              .on("broadcast", { event: "INSERT" }, ({ payload }) => {
                if (payload?.record?.id)
                  live?.onEvent({
                    type: "message",
                    message: toMessage(payload.record),
                  });
              })
              // The only change made to a sent message: its link's preview.
              .on("broadcast", { event: "UPDATE" }, ({ payload }) => {
                const preview = toLinkPreview(payload?.record?.link_preview);
                if (payload?.record?.id && preview)
                  live?.onEvent({
                    type: "preview",
                    channelId: channel.id,
                    messageId: payload.record.id,
                    preview,
                  });
              })
              .on("broadcast", { event: "rsvp" }, ({ payload }) => {
                if (typeof payload?.meetup_id === "string")
                  live?.onEvent({
                    type: "rsvp",
                    meetupId: payload.meetup_id,
                    profileId: payload.profile_id,
                    going: payload.going === true,
                  });
              })
              // Sent by the database, so it can be believed.
              .on("broadcast", { event: "reaction" }, ({ payload }) => {
                if (typeof payload?.message_id === "string")
                  live?.onEvent({
                    type: "reaction",
                    channelId: channel.id,
                    messageId: payload.message_id,
                    emoji: payload.emoji,
                    profileId: payload.profile_id,
                    on: payload.on === true,
                  });
              })
              // The sender names themself here, so treat it as a hint,
              // never as proof of who's there.
              .on("broadcast", { event: "typing" }, ({ payload }) => {
                if (typeof payload?.profileId === "string")
                  live?.onEvent({
                    type: "typing",
                    channelId: channel.id,
                    parentId:
                      typeof payload.parentId === "string"
                        ? payload.parentId
                        : null,
                    profileId: payload.profileId,
                    seconds: payload.typing ? TYPING_SECONDS : 0,
                  });
              }),
          );
        }

        // This person's own topic: what they read on another device, and
        // news of the private channels they're in.
        if (!topics.has(mine))
          join(
            mine,
            supabase
              .channel(mine, { config: { private: true } })
              .on("broadcast", { event: "changed" }, () =>
                live?.onEvent({ type: "changed" }),
              )
              .on("broadcast", { event: "read" }, ({ payload }) => {
                if (
                  typeof payload?.channelId === "string" &&
                  typeof payload?.lastReadAt === "string"
                )
                  live?.onEvent({
                    type: "read",
                    channelId: payload.channelId,
                    lastReadAt: iso(payload.lastReadAt),
                  });
              })
              .on("broadcast", { event: "notify" }, ({ payload }) => {
                if (typeof payload?.channelId === "string")
                  live?.onEvent({
                    type: "notify",
                    channelId: payload.channelId,
                    notify: payload.notify,
                  });
              })
              .on("broadcast", { event: "thread-read" }, ({ payload }) => {
                if (
                  typeof payload?.parentId === "string" &&
                  typeof payload?.lastReadAt === "string"
                )
                  live?.onEvent({
                    type: "threadRead",
                    parentId: payload.parentId,
                    lastReadAt: iso(payload.lastReadAt),
                  });
              }),
          );

        for (const club of snapshot.clubs) {
          const key = `club:${club.id}`;
          if (topics.has(key)) continue;
          const seen = new Map<string, Presence>();
          online.set(key, seen);
          const topic = supabase
            .channel(key, {
              config: { private: true, presence: { key: snapshot.me.id } },
            })
            .on("broadcast", { event: "changed" }, () =>
              live?.onEvent({ type: "changed" }),
            )
            .on("presence", { event: "sync" }, () => {
              // Someone is online if any of their tabs is in use, and
              // away if every one has gone quiet.
              const now = new Map<string, Presence>();
              for (const [id, tabs] of Object.entries(
                topic.presenceState<{ away?: boolean }>(),
              ))
                now.set(
                  id,
                  tabs.some((tab) => tab.away !== true) ? "online" : "away",
                );
              for (const [id, presence] of now)
                if (seen.get(id) !== presence) report(id, presence);
              for (const id of [...seen.keys()])
                if (!now.has(id)) {
                  seen.delete(id);
                  report(id, "offline");
                }
              now.forEach((presence, id) => seen.set(id, presence));
            });
          join(key, topic, () => void topic.track({ away }));
        }

        publish();
      });

      return () => {
        // A stop that was overtaken by a newer connect has nothing to do.
        if (live !== handlers) return;
        closed = true;
        live = null;
        listening = false;
        dropped = false;
        window.removeEventListener("online", publish);
        window.removeEventListener("offline", wentOffline);
        topics.forEach((topic) => void supabase.removeChannel(topic));
        topics.clear();
        joined.clear();
        online.clear();
        leaving.forEach(clearTimeout);
        leaving.clear();
      };
    },

    setAway(next) {
      if (away === next) return;
      away = next;
      for (const key of online.keys())
        if (joined.get(key)) void topics.get(key)?.track({ away });
    },

    sendTyping(channelId, profileId, typing, parentId) {
      void topics.get(channelId)?.send({
        type: "broadcast",
        event: "typing",
        payload: { profileId, typing, parentId },
      });
    },
  };
}
