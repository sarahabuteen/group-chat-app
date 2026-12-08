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
export type ChatEvent = { type: "message"; message: Message };

// One interface, two sources: Supabase for members, an in-browser copy of
// the sample data for guests (spec/technical-requirements.md, The Guest
// Data Layer). Components only ever talk to the store, never to a source.
export type DataSource = {
  load(): Promise<Snapshot>;
  // The newest messages in a channel, oldest first.
  loadMessages(channelId: string): Promise<Message[]>;
  sendMessage(message: NewMessage, authorId: string): Promise<Message>;
};
