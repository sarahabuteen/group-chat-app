import { createStore } from "zustand/vanilla";
import type {
  Channel,
  ChatEvent,
  Club,
  DataSource,
  Message,
  Profile,
} from "./types";

export type ChatState = {
  status: "loading" | "ready" | "error";
  me: Profile | null;
  profiles: Record<string, Profile>;
  clubs: Club[];
  channels: Channel[];
  // Per channel, oldest first. Missing until the channel has been opened.
  messages: Record<string, Message[]>;

  load(): Promise<void>;
  openChannel(channelId: string): Promise<void>;
  sendMessage(channelId: string, body: string): Promise<void>;
  // The one way in for anything live: a real-time event, the guest script,
  // or the server's answer to your own send.
  applyEvent(event: ChatEvent): void;
};

// By time, with the id as the tie-breaker: ids aren't in time order.
const byTime = (a: Message, b: Message) =>
  a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

// Adds a message, or replaces the copy already there: the same id, or the
// optimistic copy with the same client id. Nothing ever appears twice.
function upsert(list: Message[], message: Message) {
  const rest = list.filter(
    (m) => m.id !== message.id && m.clientId !== message.clientId,
  );
  return [...rest, message].sort(byTime);
}

export function createChatStore(source: DataSource) {
  return createStore<ChatState>()((set, get) => ({
    status: "loading",
    me: null,
    profiles: {},
    clubs: [],
    channels: [],
    messages: {},

    async load() {
      try {
        const snapshot = await source.load();
        set({
          status: "ready",
          me: snapshot.me,
          profiles: Object.fromEntries(snapshot.profiles.map((p) => [p.id, p])),
          clubs: snapshot.clubs,
          channels: snapshot.channels,
        });
      } catch {
        set({ status: "error" });
      }
    },

    async openChannel(channelId) {
      if (get().messages[channelId]) return;
      const loaded = await source.loadMessages(channelId);
      set((state) => ({
        messages: {
          ...state.messages,
          // Keep anything that arrived while the history was loading.
          [channelId]: (state.messages[channelId] ?? []).reduce(upsert, loaded),
        },
      }));
    },

    async sendMessage(channelId, body) {
      const me = get().me;
      if (!me) return;

      const clientId = crypto.randomUUID();
      const optimistic: Message = {
        id: clientId,
        channelId,
        authorId: me.id,
        parentId: null,
        body,
        clientId,
        createdAt: new Date().toISOString(),
        editedAt: null,
        status: "sending",
      };
      get().applyEvent({ type: "message", message: optimistic });

      try {
        const message = await source.sendMessage(
          { channelId, body, clientId, parentId: null },
          me.id,
        );
        get().applyEvent({ type: "message", message });
      } catch {
        get().applyEvent({
          type: "message",
          message: { ...optimistic, status: "failed" },
        });
      }
    },

    applyEvent(event) {
      if (event.type === "message") {
        const { message } = event;
        set((state) => {
          const list = state.messages[message.channelId] ?? [];
          // A late "sending" or "failed" copy never replaces a confirmed one.
          const confirmed = list.some(
            (m) => m.clientId === message.clientId && !m.status,
          );
          if (message.status && confirmed) return state;
          return {
            messages: {
              ...state.messages,
              [message.channelId]: upsert(list, message),
            },
          };
        });
      }
    },
  }));
}

export type ChatStore = ReturnType<typeof createChatStore>;
