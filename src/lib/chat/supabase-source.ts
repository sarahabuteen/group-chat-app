import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";
import { TYPING_SECONDS } from "./store";
import type {
  Channel,
  Club,
  Connection,
  DataSource,
  Message,
  Profile,
} from "./types";

const PAGE_SIZE = 50;
const UNIQUE_VIOLATION = "23505";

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
  const topics = new Map<string, ReturnType<typeof supabase.channel>>();

  return {
    async load() {
      const { data: auth } = await supabase.auth.getClaims();
      const userId = auth?.claims?.sub;
      if (!userId) throw new Error("Not signed in");

      const [profiles, clubs, clubMembers, channels] = await Promise.all([
        supabase.from("profiles").select("id, user_id, display_name, avatar_seed"),
        supabase.from("clubs").select("*").order("created_at"),
        supabase.from("club_members").select("club_id, profile_id"),
        supabase.from("channels").select("*").order("name"),
      ]).then((results) => [
        unwrap(results[0]),
        unwrap(results[1]),
        unwrap(results[2]),
        unwrap(results[3]),
      ] as const);

      const mine = profiles.find((p) => p.user_id === userId);
      if (!mine) throw new Error("No profile");

      const joined = new Set(
        unwrap(
          await supabase
            .from("channel_members")
            .select("channel_id")
            .eq("profile_id", mine.id),
        ).map((row) => row.channel_id),
      );

      return {
        me: toProfile(mine),
        profiles: profiles.map(toProfile),
        clubs: clubs.map(
          (club): Club => ({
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
          }),
        ),
        channels: channels.map(
          (channel): Channel => ({
            id: channel.id,
            clubId: channel.club_id,
            name: channel.name,
            topic: channel.topic,
            isPrivate: channel.is_private,
            isMember: joined.has(channel.id),
          }),
        ),
      };
    },

    async loadMessages(channelId) {
      const rows = unwrap(
        await supabase
          .from("messages")
          .select("*")
          .eq("channel_id", channelId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(PAGE_SIZE),
      );
      return rows.map(toMessage).reverse();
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

      const report = (topic: string, status: string) => {
        if (closed) return;
        joined.set(topic, status === "SUBSCRIBED");
        const states = [...joined.values()];
        const connection: Connection = states.every(Boolean)
          ? "connected"
          : status === "SUBSCRIBED"
            ? "connecting"
            : "offline";
        onConnection(connection);
      };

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
                onEvent({ type: "message", message: toMessage(payload.record) });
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

        for (const club of snapshot.clubs) {
          const name = `club:${club.id}`;
          joined.set(name, false);
          const seen = new Set<string>();
          online.set(club.id, seen);
          const topic = supabase
            .channel(name, {
              config: { private: true, presence: { key: snapshot.me.id } },
            })
            .on("presence", { event: "sync" }, () => {
              const now = new Set(Object.keys(topic.presenceState()));
              for (const id of now)
                if (!seen.has(id))
                  onEvent({ type: "presence", profileId: id, presence: "online" });
              for (const id of seen)
                if (!now.has(id))
                  onEvent({ type: "presence", profileId: id, presence: "offline" });
              seen.clear();
              now.forEach((id) => seen.add(id));
            })
            .subscribe((status) => {
              report(name, status);
              if (status === "SUBSCRIBED") void topic.track({});
            });
          topics.set(name, topic);
        }
      });

      return () => {
        closed = true;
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
