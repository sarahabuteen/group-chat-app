import type { GuestData } from "@/lib/guest/types";
import type { DataSource, Message } from "./types";

const PAGE_SIZE = 50;

// The guests' source: a copy of the sample data held in this tab. Nothing
// reaches the database or storage, and a reload starts again.
export function createGuestSource(): DataSource {
  let data: GuestData | null = null;
  const messages: Message[] = [];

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

      return {
        me: loaded.me,
        profiles: loaded.profiles,
        clubs: loaded.clubs,
        channels: loaded.channels,
      };
    },

    async loadMessages(channelId) {
      return messages
        .filter((m) => m.channelId === channelId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(-PAGE_SIZE);
    },

    async loadMessagesSince(channelId, since) {
      return messages
        .filter((m) => m.channelId === channelId && m.createdAt >= since)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },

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
