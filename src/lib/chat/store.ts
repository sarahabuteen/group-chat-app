import { createStore } from "zustand/vanilla";
import { withReaction } from "./reactions";
import type {
  Channel,
  ChatEvent,
  Club,
  ChannelDraft,
  ProfileDraft,
  ClubDraft,
  Connection,
  DataSource,
  Invite,
  Meetup,
  MeetupDraft,
  Message,
  Notify,
  Photo,
  Page,
  Presence,
  Profile,
  Unread,
} from "./types";

// How long to wait for more changes to a club before loading it again.
const CHANGE_DELAY = 500;
// Reads are recorded at most this often per channel.
const READ_DELAY = 800;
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
  // Each channel's current meet-up, by channel id.
  meetups: Record<string, Meetup>;
  // Per channel, oldest first. Missing until the channel has been opened.
  messages: Record<string, Message[]>;
  // Per channel, whether older messages are left to load. Missing until
  // the channel's first page is in.
  history: Record<string, "more" | "loading" | "done">;
  // Per joined channel: where this person has read up to, and what's new.
  unread: Record<string, Unread>;
  // Per channel, where the "new" line is drawn: the read position when the
  // channel was opened, so the line stays put while you read past it.
  markers: Record<string, string | null>;
  // How many times each channel has been opened, so the view knows to
  // land again.
  entries: Record<string, number>;
  // The channel whose newest message is on screen right now, if any. What
  // arrives there is read as it lands.
  reading: string | null;
  // Anyone missing is offline.
  presence: Record<string, Presence>;
  // Where this person has read up to in each thread they've opened, by
  // the id of the message it hangs from.
  threadReads: Record<string, string>;
  // Who's typing and when that runs out (a timestamp): by channel id for
  // the channel itself, and by parent message id for a thread.
  typing: Record<string, Record<string, number>>;

  // Loads everything and starts the live events. Returns how to stop them.
  start(): () => void;
  openChannel(channelId: string): Promise<void>;
  // Clubs. Each makes the change, then loads everything again, so what's
  // on screen is what the source says. They reject if the change fails.
  createClub(draft: ClubDraft): Promise<string>;
  // What an invite link leads to, or null if it leads nowhere.
  loadInvite(code: string): Promise<Invite | null>;
  joinClub(code: string): Promise<string>;
  leaveClub(clubId: string): Promise<void>;
  updateClub(clubId: string, draft: ClubDraft): Promise<void>;
  setClubColors(clubId: string, colors: Club["colors"]): Promise<void>;
  deleteClub(clubId: string): Promise<void>;
  // Channels: each resolves once the change shows in the lists here.
  createChannel(clubId: string, draft: ChannelDraft): Promise<string>;
  joinChannel(channelId: string): Promise<void>;
  leaveChannel(channelId: string): Promise<void>;
  updateChannel(
    channelId: string,
    draft: Pick<ChannelDraft, "name" | "topic">,
  ): Promise<void>;
  addChannelMember(channelId: string, profileId: string): Promise<void>;
  deleteChannel(channelId: string): Promise<void>;
  // Meet-ups: each resolves once the change shows here.
  planMeetup(channelId: string, draft: MeetupDraft): Promise<void>;
  updateMeetup(meetupId: string, draft: MeetupDraft): Promise<void>;
  cancelMeetup(meetupId: string, reason: string): Promise<void>;
  // Says you're going to a channel's meet-up, or takes it back. Shows at
  // once, and is undone if the source refuses it.
  toggleRsvp(channelId: string): Promise<void>;
  updateProfile(draft: ProfileDraft): Promise<void>;
  // The DM with someone in a club: resolves with its id once it's here.
  openDm(clubId: string, profileId: string): Promise<string>;
  // Call when a channel comes on screen: decides where its "new" line goes.
  enterChannel(channelId: string): void;
  // Call as the newest message comes into view or leaves it.
  setReading(channelId: string, reading: boolean): void;
  // Loads the page before the oldest message here, if there is one.
  loadOlder(channelId: string): Promise<void>;
  // parentId makes it a reply in that message's thread.
  sendMessage(
    channelId: string,
    body: string,
    parentId?: string | null,
    photo?: Photo | null,
  ): Promise<void>;
  // Call while a thread is open and on screen: everything in it is read.
  readThread(channelId: string, parentId: string): void;
  // Changes what a channel raises a badge for. Shows at once, and is undone
  // if the source refuses it.
  setNotify(channelId: string, notify: Notify): Promise<void>;
  // Searches a club's messages. Results aren't kept here: they belong to
  // the search that asked.
  search(clubId: string, query: string): Promise<Message[]>;
  // Photos go to the source as they are: nothing of an upload is kept here.
  uploadPhoto: DataSource["uploadPhoto"];
  removePhoto: DataSource["removePhoto"];
  photoUrl: DataSource["photoUrl"];
  // For a message that failed to send: try it again, or drop it. A retry
  // keeps the message's client id, so it can only ever arrive once.
  retryMessage(channelId: string, clientId: string): Promise<void>;
  deleteFailedMessage(channelId: string, clientId: string): void;
  // Adds your reaction to a message, or takes it back if it's there. Shows
  // at once, and is undone if the source refuses it.
  toggleReaction(
    channelId: string,
    messageId: string,
    emoji: string,
  ): Promise<void>;
  // Call as the person types; pass false when they stop or clear the field.
  setTyping(channelId: string, typing: boolean, parentId?: string | null): void;
  // You've stopped using the app for a while, or you're back.
  setAway(away: boolean): void;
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
            photo: sending.photo,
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

    const readTimers = new Map<string, ReturnType<typeof setTimeout>>();

    // Marks a channel as read up to its newest message, here at once and
    // in the source shortly after, so a burst of messages is one write.
    function markRead(channelId: string) {
      const state = get();
      const current = state.unread[channelId];
      if (!current) return;
      const newest = state.messages[channelId]?.findLast((m) => !m.status);
      const lastReadAt =
        newest && newest.createdAt > current.lastReadAt
          ? newest.createdAt
          : current.lastReadAt;
      if (lastReadAt === current.lastReadAt && current.count === 0) return;

      set({
        unread: {
          ...state.unread,
          [channelId]: { ...current, lastReadAt, count: 0, mentions: 0 },
        },
      });
      clearTimeout(readTimers.get(channelId));
      readTimers.set(
        channelId,
        setTimeout(() => {
          readTimers.delete(channelId);
          // If this fails, the next read or reconnect puts it right.
          source
            .markRead(channelId, get().unread[channelId].lastReadAt)
            .catch(() => {});
        }, READ_DELAY),
      );
    }

    // The counts as the source has them. The channel being read stays read.
    async function refreshUnread() {
      const unread = await source.loadUnread();
      const reading = get().reading;
      if (reading && unread[reading])
        unread[reading] = { ...unread[reading], count: 0, mentions: 0 };
      set({ unread });
      if (reading) markRead(reading);
    }

    // Several things can change the counts at once (a burst of replies):
    // ask once they've settled.
    let unreadTimer: ReturnType<typeof setTimeout> | undefined;
    function refreshUnreadSoon() {
      clearTimeout(unreadTimer);
      unreadTimer = setTimeout(() => {
        refreshUnread().catch(() => {});
      }, CHANGE_DELAY);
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
        // Reactions can land on any message, however old: take the source's
        // word for everything loaded here.
        const oldest = get().messages[channelId]?.find((m) => !m.status);
        if (!oldest) return;
        const reactions = await source.loadReactions(
          channelId,
          oldest.createdAt,
        );
        set((state) => ({
          messages: {
            ...state.messages,
            [channelId]: (state.messages[channelId] ?? []).map((m) => {
              const now = reactions[m.id] ?? [];
              return m.status ||
                JSON.stringify(now) === JSON.stringify(m.reactions)
                ? m
                : { ...m, reactions: now };
            }),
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
            .reduce(upsert, page.messages),
        },
        history: {
          ...state.history,
          [channelId]: page.hasMore ? "more" : "done",
        },
      }));
    }

    let stopped = false;
    let disconnect = () => {};
    let reloadTimer: ReturnType<typeof setTimeout> | undefined;

    // Loads everything this person can see, and listens to it. Called at
    // the start, and again whenever a club, a channel or its people
    // change: a club or channel you've left goes quiet at once.
    async function loadAndConnect() {
      const snapshot = await source.load();
      if (stopped) return;
      set({
        status: "ready",
        me: snapshot.me,
        profiles: Object.fromEntries(snapshot.profiles.map((p) => [p.id, p])),
        clubs: snapshot.clubs,
        channels: snapshot.channels,
        meetups: Object.fromEntries(
          snapshot.meetups.map((m) => [m.channelId, m]),
        ),
        unread: snapshot.unread,
        threadReads: { ...snapshot.threadReads, ...get().threadReads },
      });
      // No disconnect first: the source moves to the new snapshot itself,
      // keeping the live topics that are still wanted.
      disconnect = source.connect(snapshot, {
        onEvent: (event) => get().applyEvent(event),
        onConnection: (connection) => {
          const was = get().connection;
          // Presence is the source's to keep right through a drop: it
          // gives everyone a grace period, then reports them gone.
          set({ connection });
          if (connection === "connected" && was !== "connected") catchUp();
        },
      });
    }

    // After a change of this person's own making.
    async function changed<T>(change: Promise<T>) {
      const result = await change;
      await loadAndConnect();
      return result;
    }

    // Runs whenever the connection comes up, the first time included:
    // messages can land between loading a channel and joining its topic.
    function catchUp() {
      refreshUnread().catch(() => {});
      for (const channelId of [...unloaded]) void get().openChannel(channelId);
      for (const channelId of opened)
        if (get().history[channelId])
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
      meetups: {},
      messages: {},
      history: {},
      unread: {},
      markers: {},
      entries: {},
      reading: null,
      presence: {},
      threadReads: {},
      typing: {},

      start() {
        stopped = false;
        set({ status: "loading" });
        loadAndConnect().catch(() => {
          if (!stopped) set({ status: "error" });
        });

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
          clearTimeout(reloadTimer);
          document.removeEventListener("visibilitychange", woke);
          disconnect();
          disconnect = () => {};
          typingTimers.forEach(clearTimeout);
          typingTimers.clear();
          readTimers.forEach(clearTimeout);
          readTimers.clear();
        };
      },

      async openChannel(channelId) {
        if (opened.has(channelId)) return;
        opened.add(channelId);
        unloaded.delete(channelId);
        let page: Page;
        try {
          page = await source.loadMessages(channelId);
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
              page.messages,
            ),
          },
          history: {
            ...state.history,
            [channelId]: page.hasMore ? "more" : "done",
          },
        }));
      },

      createClub: (draft) => changed(source.createClub(draft)),
      loadInvite: (code) => source.loadInvite(code),
      joinClub: (code) => changed(source.joinClub(code)),
      leaveClub: (clubId) => changed(source.leaveClub(clubId)),
      updateClub: (clubId, draft) => changed(source.updateClub(clubId, draft)),
      setClubColors: (clubId, colors) =>
        changed(source.setClubColors(clubId, colors)),
      deleteClub: (clubId) => changed(source.deleteClub(clubId)),

      createChannel: (clubId, draft) =>
        changed(source.createChannel(clubId, draft)),
      joinChannel: (channelId) => changed(source.joinChannel(channelId)),
      leaveChannel: (channelId) => changed(source.leaveChannel(channelId)),
      updateChannel: (channelId, draft) =>
        changed(source.updateChannel(channelId, draft)),
      addChannelMember: (channelId, profileId) =>
        changed(source.addChannelMember(channelId, profileId)),
      deleteChannel: (channelId) => changed(source.deleteChannel(channelId)),

      updateProfile: (draft) => changed(source.updateProfile(draft)),

      async openDm(clubId, profileId) {
        // One that's already here needs no round trip.
        const existing = get().channels.find(
          (c) =>
            c.isDm &&
            c.isMember &&
            c.clubId === clubId &&
            c.memberIds.includes(profileId),
        );
        return existing
          ? existing.id
          : changed(source.openDm(clubId, profileId));
      },

      enterChannel(channelId) {
        set((state) => {
          const unread = state.unread[channelId];
          return {
            markers: {
              ...state.markers,
              [channelId]: unread?.count ? unread.lastReadAt : null,
            },
            entries: {
              ...state.entries,
              [channelId]: (state.entries[channelId] ?? 0) + 1,
            },
          };
        });
      },

      setReading(channelId, reading) {
        if (reading) {
          if (get().reading !== channelId) set({ reading: channelId });
          markRead(channelId);
        } else if (get().reading === channelId) set({ reading: null });
      },

      async loadOlder(channelId) {
        if (get().history[channelId] !== "more") return;
        // Count back from the oldest message the server knows about.
        const oldest = get().messages[channelId]?.find((m) => !m.status);
        if (!oldest) return;
        const mark = (value: ChatState["history"][string]) =>
          set((state) => ({
            history: { ...state.history, [channelId]: value },
          }));

        mark("loading");
        try {
          const page = await source.loadMessages(channelId, oldest);
          set((state) => ({
            messages: {
              ...state.messages,
              [channelId]: page.messages.reduce(
                upsert,
                state.messages[channelId] ?? [],
              ),
            },
          }));
          mark(page.hasMore ? "more" : "done");
        } catch {
          // Scrolling up again tries again.
          mark("more");
        }
      },

      async sendMessage(channelId, body, parentId = null, photo = null) {
        const me = get().me;
        if (!me) return;

        const clientId = crypto.randomUUID();
        const optimistic: Message = {
          id: clientId,
          channelId,
          authorId: me.id,
          parentId,
          body,
          clientId,
          createdAt: new Date().toISOString(),
          editedAt: null,
          reactions: [],
          photo,
          linkPreview: null,
          status: "sending",
        };
        lastTypingSent = 0;
        await deliver(optimistic);
      },

      planMeetup: (channelId, draft) =>
        changed(source.planMeetup(channelId, draft)),
      updateMeetup: (meetupId, draft) =>
        changed(source.updateMeetup(meetupId, draft)),
      cancelMeetup: (meetupId, reason) =>
        changed(source.cancelMeetup(meetupId, reason)),

      async toggleRsvp(channelId) {
        const me = get().me;
        const meetup = get().meetups[channelId];
        if (!me || !meetup) return;
        const going = !meetup.goingIds.includes(me.id);
        const rsvp = { meetupId: meetup.id, profileId: me.id };
        get().applyEvent({ type: "rsvp", ...rsvp, going });
        try {
          await source.setRsvp(meetup, going, me.id);
        } catch (error) {
          get().applyEvent({ type: "rsvp", ...rsvp, going: !going });
          throw error;
        }
      },

      async toggleReaction(channelId, messageId, emoji) {
        const me = get().me;
        const message = get().messages[channelId]?.find(
          (m) => m.id === messageId && !m.status,
        );
        if (!me || !message) return;
        const on = !message.reactions.some(
          (r) => r.emoji === emoji && r.profileIds.includes(me.id),
        );
        const reaction = { channelId, messageId, emoji, profileId: me.id };
        get().applyEvent({ type: "reaction", ...reaction, on });
        try {
          await source.setReaction({ channelId, messageId, emoji, on }, me.id);
        } catch (error) {
          get().applyEvent({ type: "reaction", ...reaction, on: !on });
          throw error;
        }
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

      search: (clubId, query) => source.search(clubId, query),
      uploadPhoto: (channelId, file, onProgress, signal) =>
        source.uploadPhoto(channelId, file, onProgress, signal),
      removePhoto: (photo) => source.removePhoto(photo),
      photoUrl: (path) => source.photoUrl(path),

      async setNotify(channelId, notify) {
        const was = get().unread[channelId]?.notify;
        if (!was || was === notify) return;
        get().applyEvent({ type: "notify", channelId, notify });
        try {
          await source.setNotify(channelId, notify);
        } catch (error) {
          get().applyEvent({ type: "notify", channelId, notify: was });
          throw error;
        }
      },

      readThread(channelId, parentId) {
        const newest = get().messages[channelId]?.findLast(
          (m) => m.parentId === parentId && !m.status,
        );
        if (!newest || newest.createdAt <= (get().threadReads[parentId] ?? ""))
          return;
        set((state) => ({
          threadReads: { ...state.threadReads, [parentId]: newest.createdAt },
        }));
        // If this fails, the next read or reload puts it right.
        source
          .markThreadRead(parentId, newest.createdAt)
          .then(refreshUnreadSoon, () => {});
      },

      setAway: (away) => source.setAway(away),

      setTyping(channelId, typing, parentId = null) {
        const me = get().me;
        if (!me) return;
        const now = Date.now();
        if (typing && now - lastTypingSent < TYPING_THROTTLE) return;
        // Nothing to take back if nothing was sent.
        if (!typing && lastTypingSent === 0) return;
        lastTypingSent = typing ? now : 0;
        source.sendTyping(channelId, me.id, typing, parentId);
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

            // Someone else's new message in the channel, not one already
            // here: it's unread, unless it's being read as it lands.
            const unread = state.unread[message.channelId];
            const counts =
              unread &&
              !message.status &&
              !message.parentId &&
              message.authorId !== state.me?.id &&
              message.createdAt > unread.lastReadAt &&
              state.reading !== message.channelId &&
              !list.some((m) => m.id === message.id);
            const mentioned =
              counts && message.body.includes(`<@${state.me?.id}>`);

            return {
              unread: counts
                ? {
                    ...state.unread,
                    [message.channelId]: {
                      ...unread,
                      count: unread.count + 1,
                      mentions: unread.mentions + (mentioned ? 1 : 0),
                    },
                  }
                : state.unread,
              // A confirmed message newer than any here moves its DM up
              // the list.
              channels:
                message.status ||
                state.channels.every(
                  (c) =>
                    c.id !== message.channelId ||
                    (c.lastMessageAt ?? "") >= message.createdAt,
                )
                  ? state.channels
                  : state.channels.map((c) =>
                      c.id === message.channelId
                        ? { ...c, lastMessageAt: message.createdAt }
                        : c,
                    ),
              // The first unread message in an open channel gets the line.
              markers:
                counts && unread.count === 0
                  ? {
                      ...state.markers,
                      [message.channelId]: unread.lastReadAt,
                    }
                  : state.markers,
              messages: {
                ...state.messages,
                // News of a message never carries its reactions: keep any
                // that got here first.
                [message.channelId]: upsert(list, {
                  ...message,
                  reactions:
                    list.find((m) => m.id === message.id)?.reactions ??
                    message.reactions,
                }),
              },
              // Their message landing is the end of their typing.
              typing: withoutTyping(
                state.typing,
                message.parentId ?? message.channelId,
                message.authorId,
              ),
            };
          });
          if (get().reading === message.channelId) markRead(message.channelId);
          // Someone's reply may have made a thread unread: the source says
          // whether this person is in it.
          if (
            message.parentId &&
            !message.status &&
            message.authorId !== get().me?.id
          )
            refreshUnreadSoon();
          return;
        }

        if (event.type === "notify") {
          set((state) => {
            const unread = state.unread[event.channelId];
            if (!unread || unread.notify === event.notify) return state;
            return {
              unread: {
                ...state.unread,
                [event.channelId]: { ...unread, notify: event.notify },
              },
            };
          });
          return;
        }

        if (event.type === "rsvp") {
          const { meetupId, profileId, going } = event;
          set((state) => {
            const meetup = Object.values(state.meetups).find(
              (m) => m.id === meetupId,
            );
            // An echo of what's already here, or a meet-up that's gone.
            if (!meetup || meetup.goingIds.includes(profileId) === going)
              return state;
            return {
              meetups: {
                ...state.meetups,
                [meetup.channelId]: {
                  ...meetup,
                  goingIds: going
                    ? [...meetup.goingIds, profileId]
                    : meetup.goingIds.filter((id) => id !== profileId),
                },
              },
            };
          });
          return;
        }

        if (event.type === "reaction") {
          const { channelId, messageId, emoji, profileId, on } = event;
          set((state) => {
            const list = state.messages[channelId];
            const message = list?.find((m) => m.id === messageId);
            if (!list || !message) return state;
            const reactions = withReaction(
              message.reactions,
              emoji,
              profileId,
              on,
            );
            // An echo of what's already here.
            if (reactions === message.reactions) return state;
            return {
              messages: {
                ...state.messages,
                [channelId]: list.map((m) =>
                  m === message ? { ...m, reactions } : m,
                ),
              },
            };
          });
          return;
        }

        if (event.type === "preview") {
          const { channelId, messageId, preview } = event;
          set((state) => {
            const list = state.messages[channelId];
            if (!list?.some((m) => m.id === messageId)) return state;
            return {
              messages: {
                ...state.messages,
                [channelId]: list.map((m) =>
                  m.id === messageId ? { ...m, linkPreview: preview } : m,
                ),
              },
            };
          });
          return;
        }

        // Someone else changed a club this person is in. Several changes
        // close together (a club deleted with all its members) are one
        // reload.
        if (event.type === "changed") {
          clearTimeout(reloadTimer);
          reloadTimer = setTimeout(() => {
            loadAndConnect().catch(() => {});
          }, CHANGE_DELAY);
          return;
        }

        // Read on another device (or the echo of a read here): take the
        // source's counts if it's ahead of this tab.
        if (event.type === "read") {
          const current = get().unread[event.channelId];
          if (current && event.lastReadAt > current.lastReadAt)
            refreshUnread().catch(() => {});
          return;
        }

        // A thread read on another device (or the echo of a read here).
        if (event.type === "threadRead") {
          if (event.lastReadAt > (get().threadReads[event.parentId] ?? "")) {
            set((state) => ({
              threadReads: {
                ...state.threadReads,
                [event.parentId]: event.lastReadAt,
              },
            }));
            refreshUnreadSoon();
          }
          return;
        }

        if (event.type === "presence") {
          set((state) => ({
            presence: { ...state.presence, [event.profileId]: event.presence },
          }));
          return;
        }

        // Typing. Your own never shows. A thread's typing is kept under its
        // parent message, the channel's under the channel.
        const { profileId, seconds } = event;
        const channelId = event.parentId ?? event.channelId;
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
