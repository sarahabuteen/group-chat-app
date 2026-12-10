import type { GuestData } from "@/lib/guest/types";
import { withReaction } from "./reactions";
import { summarizeThreads } from "./threads";
import { searchLocally } from "./search";
import { PAGE_SIZE } from "./types";
import type {
  Club,
  Channel,
  DataSource,
  Meetup,
  Notify,
  LiveHandlers,
  Message,
  Snapshot,
  Unread,
} from "./types";

const membersOnly = async (): Promise<never> => {
  throw new Error("Sign up to do this");
};

// The guests' source: a copy of the sample data held in this tab. Nothing
// reaches the database or storage, and a reload starts again.
export function createGuestSource(): DataSource {
  let data: GuestData | null = null;
  const messages: Message[] = [];
  const lastReadAt: Record<string, string> = {};
  // The guest's own notification settings, kept for this tab.
  const notify: Record<string, Notify> = {};
  // Threads the guest has read here, by parent message.
  const threadReads: Record<string, string> = {};
  // The channels and DMs, with any DMs the guest has started here.
  let channels: Channel[] = [];
  let live: LiveHandlers | null = null;
  let stop: (() => void) | null = null;
  // Each channel's meet-up, with whatever the guest has planned or changed.
  let meetups: Meetup[] = [];

  function rsvp(meetupId: string, profileId: string, going: boolean) {
    meetups = meetups.map((m) =>
      m.id !== meetupId || m.goingIds.includes(profileId) === going
        ? m
        : {
            ...m,
            goingIds: going
              ? [...m.goingIds, profileId]
              : m.goingIds.filter((id) => id !== profileId),
          },
    );
  }

  // The themes this guest has tried, by club.
  const themes: Record<string, Club["colors"]> = {};

  async function snapshot(loaded: GuestData): Promise<Snapshot> {
    return {
      me: loaded.me,
      profiles: loaded.profiles,
      clubs: loaded.clubs.map((club) =>
        themes[club.id] ? { ...club, colors: themes[club.id] } : club,
      ),
      // With each one's newest message as it stands now.
      channels: channels.map((channel) => ({
        ...channel,
        lastMessageAt:
          messages
            .filter((m) => m.channelId === channel.id)
            .map((m) => m.createdAt)
            .sort()
            .at(-1) ?? null,
      })),
      meetups,
      unread: await loadUnread(),
      threadReads: { ...threadReads },
    };
  }

  // Counted from the messages here, the way the database counts for members.
  async function loadUnread() {
    if (!data) return {};
    const me = data.me.id;
    return Object.fromEntries(
      channels.map((channel): [string, Unread] => {
        const since = lastReadAt[channel.id];
        const here = messages
          .filter((m) => m.channelId === channel.id)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        const threads = [...summarizeThreads(here, me, threadReads).values()];
        const unread = messages.filter(
          (m) =>
            m.channelId === channel.id &&
            !m.parentId &&
            m.authorId !== me &&
            m.createdAt > since,
        );
        return [
          channel.id,
          {
            lastReadAt: since,
            count: unread.length,
            mentions: unread.filter((m) => m.body.includes(`<@${me}>`)).length,
            threads: threads.filter((thread) => thread.unread > 0).length,
            notify: notify[channel.id] ?? "all",
          },
        ];
      }),
    );
  }

  function react(
    messageId: string,
    emoji: string,
    profileId: string,
    on: boolean,
  ) {
    const index = messages.findIndex((m) => m.id === messageId);
    if (index >= 0)
      messages[index] = {
        ...messages[index],
        reactions: withReaction(
          messages[index].reactions,
          emoji,
          profileId,
          on,
        ),
      };
  }

  return {
    async load() {
      // Loading again (after starting a DM) keeps what's happened here.
      if (data) return snapshot(data);

      const response = await fetch("/guest/data");
      if (!response.ok) throw new Error("No guest data");
      const loaded: GuestData = await response.json();
      data = loaded;

      // The data is written around one moment. Move every time by the gap
      // between then and now, so the newest messages are always minutes old
      // (data/README.md, Times).
      const shift = Date.now() - Date.parse(loaded.now);
      const moved = (time: string) =>
        new Date(Date.parse(time) + shift).toISOString();
      messages.length = 0;
      for (const message of loaded.messages)
        messages.push({
          ...message,
          createdAt: moved(message.createdAt),
          editedAt: message.editedAt ? moved(message.editedAt) : null,
        });

      const arrived = new Date().toISOString();
      for (const channel of loaded.channels)
        lastReadAt[channel.id] = loaded.lastReadAt[channel.id]
          ? moved(loaded.lastReadAt[channel.id])
          : arrived;

      channels = loaded.channels;
      // The sample clubs meet wherever the guest is: their meet-ups keep
      // their distance from now, and read in the guest's own time zone.
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      meetups = loaded.meetups.map((m) => ({
        ...m,
        startsAt: moved(m.startsAt),
        timeZone,
      }));
      return snapshot(loaded);
    },

    async loadMessages(channelId, before) {
      const older = messages
        .filter(
          (m) =>
            m.channelId === channelId &&
            (!before ||
              m.createdAt < before.createdAt ||
              (m.createdAt === before.createdAt && m.id < before.id)),
        )
        .sort(
          (a, b) =>
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
        );
      return {
        messages: older.slice(-PAGE_SIZE),
        hasMore: older.length > PAGE_SIZE,
      };
    },

    async loadMessagesSince(channelId, since) {
      return messages
        .filter((m) => m.channelId === channelId && m.createdAt >= since)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

    loadUnread,

    async markRead(channelId, at) {
      if (at > lastReadAt[channelId]) lastReadAt[channelId] = at;
    },

    // A guest's meet-ups live in this tab, like everything else they do.
    async planMeetup(channelId, draft) {
      if (!data) return;
      meetups = [
        ...meetups.filter((m) => m.channelId !== channelId),
        {
          ...draft,
          id: crypto.randomUUID(),
          channelId,
          organizerId: data.me.id,
          goingIds: [data.me.id],
          canceledReason: null,
        },
      ];
    },

    async updateMeetup(meetupId, draft) {
      meetups = meetups.map((m) =>
        m.id === meetupId ? { ...m, ...draft } : m,
      );
    },

    async cancelMeetup(meetupId, reason) {
      meetups = meetups.map((m) =>
        m.id === meetupId ? { ...m, canceledReason: reason } : m,
      );
    },

    async setRsvp({ id }, going, profileId) {
      rsvp(id, profileId, going);
    },

    // A guest's photo never leaves the tab: it's shown from memory.
    async uploadPhoto(_channelId, file, onProgress) {
      onProgress(1);
      return { url: URL.createObjectURL(file) };
    },
    async removePhoto({ url }) {
      if (url) URL.revokeObjectURL(url);
    },
    async photoUrl(path) {
      return path;
    },

    async search(clubId, query) {
      if (!data) return [];
      const inClub = new Set(
        channels.filter((c) => c.clubId === clubId).map((c) => c.id),
      );
      return searchLocally(
        messages.filter((m) => inClub.has(m.channelId)),
        query,
        Object.fromEntries(data.profiles.map((p) => [p.id, p])),
        channels,
      );
    },

    async setNotify(channelId, level) {
      notify[channelId] = level;
    },

    async markThreadRead(parentId, at) {
      if (at > (threadReads[parentId] ?? "")) threadReads[parentId] = at;
    },

    // Clubs and channels are real things in the database, which guests
    // never touch.
    createChannel: membersOnly,
    joinChannel: membersOnly,
    leaveChannel: membersOnly,
    updateChannel: membersOnly,
    addChannelMember: membersOnly,
    deleteChannel: membersOnly,
    // A DM a guest starts lives in this tab, like everything else they do.
    async openDm(clubId, profileId) {
      const id = `dm_${clubId}_${profileId}`;
      channels = [
        ...channels,
        {
          id,
          clubId,
          name: "",
          topic: null,
          isPrivate: true,
          isMember: true,
          memberIds: [profileId],
          creatorId: null,
          isDm: true,
          lastMessageAt: null,
        },
      ];
      lastReadAt[id] = new Date().toISOString();
      return id;
    },

    updateProfile: membersOnly,
    createClub: membersOnly,
    loadInvite: membersOnly,
    joinClub: membersOnly,
    leaveClub: membersOnly,
    updateClub: membersOnly,
    // Trying a theme is the one club change a guest can make. It lasts as
    // long as the tab does.
    async setClubColors(clubId, colors) {
      themes[clubId] = colors;
    },
    deleteClub: membersOnly,

    async sendMessage(
      { channelId, body, clientId, parentId, photo },
      authorId,
    ) {
      const message: Message = {
        id: clientId,
        channelId,
        authorId,
        parentId,
        body,
        clientId,
        createdAt: new Date().toISOString(),
        editedAt: null,
        reactions: [],
        photo,
        // A guest's links stay links: nothing a guest types reaches the
        // server, so there's no page for it to fetch.
        linkPreview: null,
      };
      messages.push(message);
      return message;
    },

    async loadReactions() {
      // Nothing is ever missed: the script plays in this tab.
      return Object.fromEntries(messages.map((m) => [m.id, m.reactions]));
    },

    // Kept here like a guest's messages, so it survives a reload of the
    // lists (though not of the page).
    async setReaction({ messageId, emoji, on }, profileId) {
      react(messageId, emoji, profileId, on);
    },

    // Who's around, then the script: each event enters the store the way a
    // real one does.
    // Called again (after starting a DM), the script carries on as it was.
    connect(_snapshot, handlers) {
      if (!data) return () => {};
      live = handlers;
      if (stop) return stop;

      for (const [profileId, presence] of Object.entries(data.presence))
        live.onEvent({ type: "presence", profileId, presence });
      live.onEvent({
        type: "presence",
        profileId: data.me.id,
        presence: "online",
      });
      live.onConnection("connected");

      const { script } = data;
      const play = ({ event }: (typeof script)[number]) => {
        if (event.type === "reaction")
          react(event.messageId, event.emoji, event.profileId, event.on);
        if (event.type === "rsvp")
          rsvp(event.meetupId, event.profileId, event.going);
        if (event.type !== "message") return live?.onEvent(event);
        const message = {
          ...event.message,
          createdAt: new Date().toISOString(),
        };
        messages.push(message);
        live?.onEvent({ type: "message", message });
      };

      // The script keeps its own time, which only passes while the tab is
      // showing: a guest who looks away comes back to where they left, not
      // to two minutes of messages landing at once, or to none left.
      let next = 0;
      let elapsed = 0;
      let showingSince = document.hidden ? null : performance.now();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const now = () =>
        elapsed +
        (showingSince === null ? 0 : performance.now() - showingSince);
      const run = () => {
        clearTimeout(timer);
        if (showingSince === null) return;
        while (next < script.length && script[next].at * 1000 <= now())
          play(script[next++]);
        if (next < script.length)
          timer = setTimeout(run, script[next].at * 1000 - now());
      };
      const onVisibility = () => {
        if (document.hidden) {
          elapsed = now();
          showingSince = null;
          clearTimeout(timer);
        } else if (showingSince === null) {
          showingSince = performance.now();
          run();
        }
      };
      document.addEventListener("visibilitychange", onVisibility);
      run();

      stop = () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisibility);
        stop = null;
        live = null;
      };
      return stop;
    },

    // There's nobody to tell.
    // Nobody else sees a guest, but they see themselves.
    setAway(away) {
      if (data)
        live?.onEvent({
          type: "presence",
          profileId: data.me.id,
          presence: away ? "away" : "online",
        });
    },

    sendTyping() {},
  };
}
