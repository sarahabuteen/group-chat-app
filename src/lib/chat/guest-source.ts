import type { GuestData } from "@/lib/guest/types";
import { PAGE_SIZE } from "./types";
import type { DataSource, Message, Unread } from "./types";

const membersOnly = async (): Promise<never> => {
  throw new Error("Sign up to do this");
};

// The guests' source: a copy of the sample data held in this tab. Nothing
// reaches the database or storage, and a reload starts again.
export function createGuestSource(): DataSource {
  let data: GuestData | null = null;
  const messages: Message[] = [];
  const lastReadAt: Record<string, string> = {};

  // Counted from the messages here, the way the database counts for members.
  async function loadUnread() {
    if (!data) return {};
    const me = data.me.id;
    return Object.fromEntries(
      data.channels.map((channel): [string, Unread] => {
        const since = lastReadAt[channel.id];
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
          },
        ];
      }),
    );
  }

  return {
    async load() {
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

      return {
        me: loaded.me,
        profiles: loaded.profiles,
        clubs: loaded.clubs,
        channels: loaded.channels,
        unread: await loadUnread(),
      };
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

    // Clubs and channels are real things in the database, which guests
    // never touch.
    createChannel: membersOnly,
    joinChannel: membersOnly,
    leaveChannel: membersOnly,
    updateChannel: membersOnly,
    addChannelMember: membersOnly,
    deleteChannel: membersOnly,
    createClub: membersOnly,
    loadInvite: membersOnly,
    joinClub: membersOnly,
    leaveClub: membersOnly,
    updateClub: membersOnly,
    deleteClub: membersOnly,

    async sendMessage({ channelId, body, clientId, parentId }, authorId) {
      const message: Message = {
        id: clientId,
        channelId,
        authorId,
        parentId,
        body,
        clientId,
        createdAt: new Date().toISOString(),
        editedAt: null,
      };
      messages.push(message);
      return message;
    },

    // Who's around, then the script: each event enters the store the way a
    // real one does.
    connect(_snapshot, { onEvent, onConnection }) {
      if (!data) return () => {};

      for (const [profileId, presence] of Object.entries(data.presence))
        onEvent({ type: "presence", profileId, presence });
      onConnection("connected");

      const timers = data.script.map(({ at, event }) =>
        setTimeout(() => {
          if (event.type !== "message") return onEvent(event);
          const message = {
            ...event.message,
            createdAt: new Date().toISOString(),
          };
          messages.push(message);
          onEvent({ type: "message", message });
        }, at * 1000),
      );

      return () => timers.forEach(clearTimeout);
    },

    // There's nobody to tell.
    sendTyping() {},
  };
}
