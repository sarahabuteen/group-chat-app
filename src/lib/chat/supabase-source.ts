import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";
import { TYPING_SECONDS } from "./store";
import { PAGE_SIZE } from "./types";
import type {
  Channel,
  Club,
  Connection,
  DataSource,
  Message,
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

const toProfile = (
  row: Pick<Tables<"profiles">, "id" | "display_name" | "avatar_seed">,
): Profile => ({
  id: row.id,
  displayName: row.display_name,
  avatarSeed: row.avatar_seed,
});

const toMessage = (row: Tables<"messages">): Message => ({
  id: row.id,
  channelId: row.channel_id,
  authorId: row.author_id,
  parentId: row.parent_id,
  body: row.body,
  clientId: row.client_id,
  createdAt: iso(row.created_at),
  editedAt: row.edited_at ? iso(row.edited_at) : null,
});

function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error || result.data === null)
    throw result.error ?? new Error("No data");
  return result.data;
}

// The members' source. Every read and write goes through row-level
// security, so it only ever returns what this person is allowed to see.
export function createSupabaseSource(): DataSource {
  const supabase = createClient();
  // The live topic of each channel this person is in, once connected.
  async function loadUnread() {
    const rows = unwrap(await supabase.rpc("unread_counts"));
    return Object.fromEntries(
      rows.map((row): [string, Unread] => [
        row.channel_id,
        {
          lastReadAt: iso(row.last_read_at),
          count: row.unread,
          mentions: row.mentions,
        },
      ]),
    );
  }

  const topics = new Map<string, ReturnType<typeof supabase.channel>>();

  return {
    async load() {
      const { data: auth } = await supabase.auth.getClaims();
      const userId = auth?.claims?.sub;
      if (!userId) throw new Error("Not signed in");

      const [profiles, clubs, clubMembers, channels] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, user_id, display_name, avatar_seed"),
        supabase.from("clubs").select("*").order("created_at"),
        supabase.from("club_members").select("club_id, profile_id"),
        supabase.from("channels").select("*").order("name"),
      ]).then(
        (results) =>
          [
            unwrap(results[0]),
            unwrap(results[1]),
            unwrap(results[2]),
            unwrap(results[3]),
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
          name: channel.name,
          topic: channel.topic,
          isPrivate: channel.is_private,
          isMember: joined.has(channel.id),
        })),
        unread,
      };
    },

    async loadMessages(channelId, before) {
      let query = supabase
        .from("messages")
        .select("*")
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
          .select("*")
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

    async deleteClub(clubId) {
      const { error } = await supabase.rpc("delete_club", { club: clubId });
      if (error) throw error;
    },

    async sendMessage({ channelId, body, clientId, parentId }, authorId) {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          channel_id: channelId,
          author_id: authorId,
          body,
          client_id: clientId,
          parent_id: parentId,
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
              .select("*")
              .eq("author_id", authorId)
              .eq("client_id", clientId)
              .single(),
          ),
        );
      }
      return toMessage(unwrap({ data, error }));
    },

    // One private topic per channel ('channel:<id>') carries its messages,
    // broadcast by the database, and typing, sent by clients. One per club
    // ('club:<id>') carries presence. The database checks membership when
    // each one is joined (supabase/migrations).
    connect(snapshot, { onEvent, onConnection }) {
      let closed = false;
      const joined = new Map<string, boolean>();
      const online = new Map<string, Set<string>>();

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
        onConnection(connection);
      };
      let dropped = false;
      const report = (topic: string, status: string) => {
        joined.set(topic, status === "SUBSCRIBED");
        // A topic that closes, errors or times out; one that's still
        // joining for the first time is only "connecting".
        dropped = status !== "SUBSCRIBED";
        publish();
      };
      const wentOffline = () => {
        online.forEach((seen) => seen.clear());
        publish();
      };
      window.addEventListener("online", publish);
      window.addEventListener("offline", wentOffline);

      // Realtime needs the session's token before a private topic is joined.
      void supabase.realtime.setAuth().then(() => {
        if (closed) return;

        for (const channel of snapshot.channels.filter((c) => c.isMember)) {
          const name = `channel:${channel.id}`;
          joined.set(name, false);
          const topic = supabase
            .channel(name, { config: { private: true } })
            .on("broadcast", { event: "INSERT" }, ({ payload }) => {
              if (payload?.record?.id)
                onEvent({
                  type: "message",
                  message: toMessage(payload.record),
                });
            })
            // The sender names themself here, so treat it as a hint, never
            // as proof of who's there.
            .on("broadcast", { event: "typing" }, ({ payload }) => {
              if (typeof payload?.profileId === "string")
                onEvent({
                  type: "typing",
                  channelId: channel.id,
                  profileId: payload.profileId,
                  seconds: payload.typing ? TYPING_SECONDS : 0,
                });
            })
            .subscribe((status) => report(name, status));
          topics.set(channel.id, topic);
        }

        // This person's own topic: what they read on another device.
        const mine = `user:${snapshot.me.id}`;
        joined.set(mine, false);
        topics.set(
          mine,
          supabase
            .channel(mine, { config: { private: true } })
            .on("broadcast", { event: "read" }, ({ payload }) => {
              if (
                typeof payload?.channelId === "string" &&
                typeof payload?.lastReadAt === "string"
              )
                onEvent({
                  type: "read",
                  channelId: payload.channelId,
                  lastReadAt: iso(payload.lastReadAt),
                });
            })
            .subscribe((status) => report(mine, status)),
        );

        for (const club of snapshot.clubs) {
          const name = `club:${club.id}`;
          joined.set(name, false);
          const seen = new Set<string>();
          online.set(club.id, seen);
          const topic = supabase
            .channel(name, {
              config: { private: true, presence: { key: snapshot.me.id } },
            })
            .on("broadcast", { event: "changed" }, () =>
              onEvent({ type: "changed" }),
            )
            .on("presence", { event: "sync" }, () => {
              const now = new Set(Object.keys(topic.presenceState()));
              for (const id of now)
                if (!seen.has(id))
                  onEvent({
                    type: "presence",
                    profileId: id,
                    presence: "online",
                  });
              for (const id of seen)
                if (!now.has(id))
                  onEvent({
                    type: "presence",
                    profileId: id,
                    presence: "offline",
                  });
              seen.clear();
              now.forEach((id) => seen.add(id));
            })
            .subscribe((status) => {
              report(name, status);
              if (status === "SUBSCRIBED") void topic.track({});
              // The store forgets presence when the connection drops, so
              // the next sync has to report everyone again.
              else seen.clear();
            });
          topics.set(name, topic);
        }
      });

      return () => {
        closed = true;
        window.removeEventListener("online", publish);
        window.removeEventListener("offline", wentOffline);
        topics.forEach((topic) => void supabase.removeChannel(topic));
        topics.clear();
      };
    },

    sendTyping(channelId, profileId, typing) {
      void topics.get(channelId)?.send({
        type: "broadcast",
        event: "typing",
        payload: { profileId, typing },
      });
    },
  };
}
