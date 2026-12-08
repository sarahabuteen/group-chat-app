// The shapes the app works in, whichever source the data comes from.

export type Profile = {
  id: string;
  displayName: string;
  avatarSeed: string;
};

export type Club = {
  id: string;
  name: string;
  description: string;
  crest: string;
  colors: { pair: string; club: string; accent: string };
  memberIds: string[];
};

export type Channel = {
  id: string;
  clubId: string;
  name: string;
  topic: string | null;
  isPrivate: boolean;
  // Whether the person browsing has joined it.
  isMember: boolean;
};

export type Message = {
  id: string;
  channelId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  // The sender's own id for the message: what matches an optimistic
  // message to the one the server confirms.
  clientId: string;
  createdAt: string;
  editedAt: string | null;
  // Only on the sender's screen, and never stored.
  status?: "sending" | "failed";
};

export type Snapshot = {
  me: Profile;
  profiles: Profile[];
  clubs: Club[];
  channels: Channel[];
};

export type NewMessage = {
  channelId: string;
  body: string;
  clientId: string;
  parentId: string | null;
};

// Everything that arrives live. Real events and the guest script's events
// are both turned into these, and enter the store through applyEvent.
export type ChatEvent =
  | { type: "message"; message: Message }
  | { type: "presence"; profileId: string; presence: Presence }
  // Someone is typing, for this many seconds unless more arrives. Zero
  // means they stopped.
  | { type: "typing"; channelId: string; profileId: string; seconds: number };

export type Presence = "online" | "away" | "offline";

// How the live connection is doing, for the people it matters to.
export type Connection = "connecting" | "connected" | "offline";

export type LiveHandlers = {
  onEvent(event: ChatEvent): void;
  onConnection(connection: Connection): void;
};

// One interface, two sources: Supabase for members, an in-browser copy of
// the sample data for guests (spec/technical-requirements.md, The Guest
// Data Layer). Components only ever talk to the store, never to a source.
export type DataSource = {
  load(): Promise<Snapshot>;
  // The newest messages in a channel, oldest first.
  loadMessages(channelId: string): Promise<Message[]>;
  // A channel's messages from a moment on, oldest first, for catching up
  // after a dropped connection. Null when there are too many to be sure of
  // having them all: load the channel afresh instead.
  loadMessagesSince(channelId: string, since: string): Promise<Message[] | null>;
  sendMessage(message: NewMessage, authorId: string): Promise<Message>;
  // Starts the live events for everything in the snapshot. Returns how to
  // stop them.
  connect(snapshot: Snapshot, handlers: LiveHandlers): () => void;
  // Tells the others in a channel that this person is typing, or stopped.
  sendTyping(channelId: string, profileId: string, typing: boolean): void;
};
