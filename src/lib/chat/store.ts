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
// A catch-up starts this far before the newest message already here: a
// message can commit after one with a later time (technical-requirements).
const CATCH_UP_OVERLAP = 30_000;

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
  // For a message that failed to send: try it again, or drop it. A retry
  // keeps the message's client id, so it can only ever arrive once.
  retryMessage(channelId: string, clientId: string): Promise<void>;
  deleteFailedMessage(channelId: string, clientId: string): void;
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
  // Channels whose history couldn't be loaded, to try again once connected.
  const unloaded = new Set<string>();

  return createStore<ChatState>()((set, get) => {
    // Shows the message as sending, then as what the source made of it:
    // the confirmed message, or the same one marked failed.
    async function deliver(sending: Message) {
      const me = get().me;
      if (!me) return;
      get().applyEvent({ type: "message", message: sending });
      try {
        const message = await source.sendMessage(
          {
            channelId: sending.channelId,
            body: sending.body,
            clientId: sending.clientId,
            parentId: sending.parentId,
          },
          me.id,
        );
        get().applyEvent({ type: "message", message });
      } catch {
        get().applyEvent({
          type: "message",
          message: { ...sending, status: "failed" },
        });
      }
    }

    // Fetches what a channel missed, from a little before its newest
    // confirmed message. The same message arriving twice is one message.
    async function catchUpChannel(channelId: string) {
      const newest = get().messages[channelId]?.findLast((m) => !m.status);
      const fresh = newest
        ? await source.loadMessagesSince(
            channelId,
            new Date(
              Date.parse(newest.createdAt) - CATCH_UP_OVERLAP,
            ).toISOString(),
          )
        : null;
      if (fresh) {
        set((state) => ({
          messages: {
            ...state.messages,
            [channelId]: fresh.reduce(upsert, state.messages[channelId] ?? []),
          },
        }));
        return;
      }
      // Nothing to count from, or too much missed to fetch as a tail: start
      // the channel again from its newest page, keeping unsent messages.
      const page = await source.loadMessages(channelId);
      set((state) => ({
        messages: {
          ...state.messages,
          [channelId]: (state.messages[channelId] ?? [])
            .filter((m) => m.status)
            .reduce(upsert, page),
        },
      }));
    }

    // Runs whenever the connection comes up, the first time included:
    // messages can land between loading a channel and joining its topic.
    function catchUp() {
      for (const channelId of [...unloaded]) void get().openChannel(channelId);
      for (const channelId of opened)
        if (get().messages[channelId])
          // If this fails, the next reconnect tries again.
          catchUpChannel(channelId).catch(() => {});
    }

    return {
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
              onConnection: (connection) => {
                const was = get().connection;
                // Nobody is known to be around while we can't hear them.
                set(
                  connection === "offline"
                    ? { connection, presence: {} }
                    : { connection },
                );
                if (connection === "connected" && was !== "connected")
                  catchUp();
              },
            });
          },
          () => {
            if (!stopped) set({ status: "error" });
          },
        );

        // A tab that was asleep may have missed things without the
        // connection ever reporting a drop.
        const woke = () => {
          if (
            document.visibilityState === "visible" &&
            get().connection === "connected"
          )
            catchUp();
        };
        document.addEventListener("visibilitychange", woke);

        return () => {
          stopped = true;
          document.removeEventListener("visibilitychange", woke);
          disconnect();
          typingTimers.forEach(clearTimeout);
          typingTimers.clear();
        };
      },

      async openChannel(channelId) {
        if (opened.has(channelId)) return;
        opened.add(channelId);
        unloaded.delete(channelId);
        let loaded: Message[];
        try {
          loaded = await source.loadMessages(channelId);
        } catch {
          // Most likely offline: catchUp opens it again once connected.
          opened.delete(channelId);
          unloaded.add(channelId);
          return;
        }
        set((state) => ({
          messages: {
            ...state.messages,
            // Keep anything that arrived while the history was loading.
            [channelId]: (state.messages[channelId] ?? []).reduce(
              upsert,
              loaded,
            ),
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
        lastTypingSent = 0;
        await deliver(optimistic);
      },

      async retryMessage(channelId, clientId) {
        const failed = get().messages[channelId]?.find(
          (m) => m.clientId === clientId && m.status === "failed",
        );
        if (failed) await deliver({ ...failed, status: "sending" });
      },

      deleteFailedMessage(channelId, clientId) {
        set((state) => ({
          messages: {
            ...state.messages,
            [channelId]: (state.messages[channelId] ?? []).filter(
              (m) => !(m.clientId === clientId && m.status === "failed"),
            ),
          },
        }));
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
    };
  });
}

export type ChatStore = ReturnType<typeof createChatStore>;
