import { createStore } from "zustand/vanilla";
import type {
  Channel,
  ChatEvent,
  Club,
  Connection,
  DataSource,
  Message,
  Presence,
  Profile,
} from "./types";

// A typing event with no follow-up clears itself after this long.
export const TYPING_SECONDS = 4;
// Tell the others at most this often while someone keeps typing.
const TYPING_THROTTLE = 1000;

export type ChatState = {
  status: "loading" | "ready" | "error";
  connection: Connection;
  me: Profile | null;
  profiles: Record<string, Profile>;
  clubs: Club[];
  channels: Channel[];
  // Per channel, oldest first. Missing until the channel has been opened.
  messages: Record<string, Message[]>;
  // Anyone missing is offline.
  presence: Record<string, Presence>;
  // Per channel, who's typing and when that runs out (a timestamp).
  typing: Record<string, Record<string, number>>;

  // Loads everything and starts the live events. Returns how to stop them.
  start(): () => void;
  openChannel(channelId: string): Promise<void>;
  sendMessage(channelId: string, body: string): Promise<void>;
  // Call as the person types; pass false when they stop or clear the field.
  setTyping(channelId: string, typing: boolean): void;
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

function withoutTyping(
  typing: ChatState["typing"],
  channelId: string,
  profileId: string,
) {
  if (!typing[channelId]?.[profileId]) return typing;
  const rest = { ...typing[channelId] };
  delete rest[profileId];
  return { ...typing, [channelId]: rest };
}

export function createChatStore(source: DataSource) {
  const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
  let lastTypingSent = 0;
  // Channels whose history has been asked for. A live message can arrive
  // in a channel before anyone opens it, so "has messages" isn't the test.
  const opened = new Set<string>();

  return createStore<ChatState>()((set, get) => ({
    status: "loading",
    connection: "connecting",
    me: null,
    profiles: {},
    clubs: [],
    channels: [],
    messages: {},
    presence: {},
    typing: {},

    start() {
      let stopped = false;
      let disconnect = () => {};

      set({ status: "loading" });
      source.load().then(
        (snapshot) => {
          if (stopped) return;
          set({
            status: "ready",
            me: snapshot.me,
            profiles: Object.fromEntries(
              snapshot.profiles.map((p) => [p.id, p]),
            ),
            clubs: snapshot.clubs,
            channels: snapshot.channels,
          });
          disconnect = source.connect(snapshot, {
            onEvent: (event) => get().applyEvent(event),
            onConnection: (connection) => set({ connection }),
          });
        },
        () => {
          if (!stopped) set({ status: "error" });
        },
      );

      return () => {
        stopped = true;
        disconnect();
        typingTimers.forEach(clearTimeout);
        typingTimers.clear();
      };
    },

    async openChannel(channelId) {
      if (opened.has(channelId)) return;
      opened.add(channelId);
      let loaded: Message[];
      try {
        loaded = await source.loadMessages(channelId);
      } catch (error) {
        opened.delete(channelId);
        throw error;
      }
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
      lastTypingSent = 0;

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

    setTyping(channelId, typing) {
      const me = get().me;
      if (!me) return;
      const now = Date.now();
      if (typing && now - lastTypingSent < TYPING_THROTTLE) return;
      // Nothing to take back if nothing was sent.
      if (!typing && lastTypingSent === 0) return;
      lastTypingSent = typing ? now : 0;
      source.sendTyping(channelId, me.id, typing);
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
            // Their message landing is the end of their typing.
            typing: withoutTyping(
              state.typing,
              message.channelId,
              message.authorId,
            ),
          };
        });
        return;
      }

      if (event.type === "presence") {
        set((state) => ({
          presence: { ...state.presence, [event.profileId]: event.presence },
        }));
        return;
      }

      // Typing. Your own never shows.
      const { channelId, profileId, seconds } = event;
      if (profileId === get().me?.id) return;
      const key = `${channelId}:${profileId}`;
      clearTimeout(typingTimers.get(key));
      typingTimers.delete(key);

      if (seconds <= 0) {
        set((state) => ({
          typing: withoutTyping(state.typing, channelId, profileId),
        }));
        return;
      }

      set((state) => ({
        typing: {
          ...state.typing,
          [channelId]: {
            ...state.typing[channelId],
            [profileId]: Date.now() + seconds * 1000,
          },
        },
      }));
      typingTimers.set(
        key,
        setTimeout(() => {
          typingTimers.delete(key);
          set((state) => ({
            typing: withoutTyping(state.typing, channelId, profileId),
          }));
        }, seconds * 1000),
      );
    },
  }));
}

export type ChatStore = ReturnType<typeof createChatStore>;
