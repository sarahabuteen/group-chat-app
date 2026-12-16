// The shapes the app works in, whichever source the data comes from.

export type Profile = {
  id: string;
  displayName: string;
  // What the generated avatar is drawn from.
  avatarSeed: string;
  // The picture they uploaded, if they have.
  avatarUrl: string | null;
};

// A change to your own profile. A new picture arrives already resized;
// null goes back to the generated avatar, and leaving it out keeps
// whichever is there.
export type ProfileDraft = {
  displayName: string;
  avatar?: Blob | null;
};

export type Club = {
  id: string;
  name: string;
  description: string;
  crest: string;
  colors: { pair: string; club: string; accent: string };
  memberIds: string[];
  ownerId: string;
  // What an invite link ends in. Empty for guests, who can't invite.
  inviteCode: string;
};

// What someone fills in to create or edit a club.
export type ClubDraft = {
  name: string;
  description: string;
  crest: string;
  // One of the curated pairs (src/lib/chat/clubs.ts), or "custom" for a
  // club with colors of its own, which editing its details leaves alone.
  pair: string;
};

// What an invite link shows before you join.
export type Invite = {
  club: Pick<Club, "id" | "name" | "description" | "crest" | "colors">;
  members: number;
  // Whether the person looking is in the club already.
  joined: boolean;
};

// A channel, or a direct message: a private channel with no name and two
// people in it.
export type Channel = {
  id: string;
  clubId: string;
  // Empty for a DM, which goes by the other person's name.
  name: string;
  topic: string | null;
  isPrivate: boolean;
  // Whether the person browsing has joined it.
  isMember: boolean;
  memberIds: string[];
  // Null once the person who made it has gone.
  creatorId: string | null;
  isDm: boolean;
  // When its newest message was sent, if it has any.
  lastMessageAt: string | null;
};

// What someone fills in to create a channel. Its name is already in the
// stored form: lowercase letters, digits and hyphens.
export type ChannelDraft = {
  name: string;
  topic: string;
  isPrivate: boolean;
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
  // Grouped by emoji, in the order each was first used.
  reactions: Reaction[];
  photo: Photo | null;
  // What its first link leads to, once the server has fetched the page.
  linkPreview: LinkPreview | null;
  // Only on the sender's screen, and never stored.
  status?: "sending" | "failed";
};

// A channel's meet-up: the next one, or the last if nothing's been planned
// since.
export type Meetup = {
  id: string;
  channelId: string;
  title: string;
  place: string;
  // The club's own measure: "8.2 km", "Ch. 1-12", "147 min".
  measure: string;
  // The instant it starts, and the time zone of the place it happens in:
  // its day and clock time are read in that zone, for everyone.
  startsAt: string;
  timeZone: string;
  // Null once the organizer has gone.
  organizerId: string | null;
  goingIds: string[];
  canceledReason: string | null;
};

// What someone fills in to plan a meet-up, or change one.
export type MeetupDraft = Pick<
  Meetup,
  "title" | "place" | "measure" | "startsAt" | "timeZone"
>;

// A photo on a message. Its size comes with it, so its space is held
// before it loads.
export type Photo = PhotoRef & {
  width: number;
  height: number;
  // The sender's description. Empty if they didn't write one.
  alt: string;
};

// What a page says about itself, fetched by the server after the message
// was sent. Only the title is certain.
export type LinkPreview = {
  // The link as it was posted: where the card goes.
  url: string;
  title: string;
  description: string | null;
  siteName: string | null;
  // On the page's own server, and https. Its size if the page gave one.
  image: { url: string; width: number | null; height: number | null } | null;
};

// Where a photo is. A member's is a file in private storage (`path`),
// shown through a short-lived address made when it's needed. A guest's
// sample photo, and one that's just been attached, has an address already
// (`url`).
// `small` is the same photo at the size a message shows it, where there's
// a way to ask for one (the sample photos' host resizes; storage doesn't).
export type PhotoRef = { path?: string; url?: string; small?: string };

export type Reaction = {
  emoji: string;
  // Who reacted with it, first to last.
  profileIds: string[];
};

// How many messages load at a time.
export const PAGE_SIZE = 50;

// Where a page of history ends: a message's time, with its id to tell
// apart messages sent in the same millisecond. Ids aren't in time order.
export type Cursor = Pick<Message, "createdAt" | "id">;

export type Page = {
  messages: Message[];
  // Whether there's anything older still to load.
  hasMore: boolean;
};

// Where one person stands in one channel. Thread replies and their own
// messages don't count.
export type Unread = {
  // Everything up to here has been read.
  lastReadAt: string;
  count: number;
  // How many of those mention this person.
  mentions: number;
  // How many of the channel's threads have replies this person hasn't
  // read. Only threads they're in count (src/lib/chat/threads.ts).
  threads: number;
  // What this person lets the channel raise a badge for
  // (src/lib/chat/notify.ts).
  notify: Notify;
};

// A channel's notification setting: everything, mentions only, or muted.
export type Notify = "all" | "mentions" | "muted";

export type Snapshot = {
  me: Profile;
  profiles: Profile[];
  clubs: Club[];
  channels: Channel[];
  // Each channel's current meet-up, for the channels that have one.
  meetups: Meetup[];
  // By channel id, for the channels this person is in.
  unread: Record<string, Unread>;
  // Where this person has read up to in each thread they've opened, by
  // the id of the message it hangs from.
  threadReads: Record<string, string>;
};

export type NewMessage = {
  channelId: string;
  body: string;
  clientId: string;
  parentId: string | null;
  photo: Photo | null;
};

// Everything that arrives live. Real events and the guest script's events
// are both turned into these, and enter the store through applyEvent.
export type ChatEvent =
  | { type: "message"; message: Message }
  | { type: "presence"; profileId: string; presence: Presence }
  // Someone added a reaction to a message, or took theirs back.
  | {
      type: "reaction";
      channelId: string;
      messageId: string;
      emoji: string;
      profileId: string;
      on: boolean;
    }
  // The server fetched the page a message links to.
  | {
      type: "preview";
      channelId: string;
      messageId: string;
      preview: LinkPreview;
    }
  // This person changed a channel's notification setting, here or on
  // another device.
  | { type: "notify"; channelId: string; notify: Notify }
  // Someone said they're going to a meet-up, or that they aren't after all.
  | { type: "rsvp"; meetupId: string; profileId: string; going: boolean }
  // A club or a channel, or who's in it, changed: load everything again.
  | { type: "changed" }
  // This person read a channel up to here, on this device or another.
  | { type: "read"; channelId: string; lastReadAt: string }
  // The same for a thread.
  | { type: "threadRead"; parentId: string; lastReadAt: string }
  // Someone is typing, for this many seconds unless more arrives. Zero
  // means they stopped. In a thread, parentId says which.
  | {
      type: "typing";
      channelId: string;
      parentId?: string | null;
      profileId: string;
      seconds: number;
    };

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
  // A page of a channel's messages, oldest first: the newest page, or the
  // one just before a message already loaded.
  loadMessages(channelId: string, before?: Cursor): Promise<Page>;
  // A channel's messages from a moment on, oldest first, for catching up
  // after a dropped connection. Null when there are too many to be sure of
  // having them all: load the channel afresh instead.
  loadMessagesSince(
    channelId: string,
    since: string,
  ): Promise<Message[] | null>;
  sendMessage(message: NewMessage, authorId: string): Promise<Message>;
  // The reactions on a channel's messages from a moment on, by message id,
  // for catching up after a dropped connection. A message that's missing
  // has none.
  loadReactions(
    channelId: string,
    since: string,
  ): Promise<Record<string, Reaction[]>>;
  // Adds this person's reaction to a message, or takes it back. Doing
  // either twice changes nothing.
  setReaction(
    reaction: {
      channelId: string;
      messageId: string;
      emoji: string;
      on: boolean;
    },
    profileId: string,
  ): Promise<void>;
  // The unread counts again, after a reconnect or a read somewhere else.
  loadUnread(): Promise<Record<string, Unread>>;
  // Records that this person has read a channel up to a moment.
  markRead(channelId: string, lastReadAt: string): Promise<void>;
  // The same for a thread, by the message it hangs from.
  markThreadRead(parentId: string, lastReadAt: string): Promise<void>;
  setNotify(channelId: string, notify: Notify): Promise<void>;
  // Photos. Uploading reports how far it's got (0 to 1) and can be stopped;
  // it goes straight to storage, never through the app's own server.
  uploadPhoto(
    channelId: string,
    file: Blob,
    onProgress: (fraction: number) => void,
    signal: AbortSignal,
  ): Promise<PhotoRef>;
  // Takes back a photo that was uploaded and then not sent.
  removePhoto(photo: PhotoRef): Promise<void>;
  // An address a stored photo can be shown from, for the next hour or so.
  photoUrl(path: string): Promise<string>;
  // The newest messages in a club that contain every word of the query,
  // from the channels this person can see. Newest first.
  search(clubId: string, query: string): Promise<Message[]>;
  // Clubs. Each returns once the change is made; the store then loads
  // everything again. Guests can't do any of these.
  createClub(draft: ClubDraft): Promise<string>;
  // Null when no club has this invite.
  loadInvite(code: string): Promise<Invite | null>;
  joinClub(code: string): Promise<string>;
  leaveClub(clubId: string): Promise<void>;
  updateClub(clubId: string, draft: ClubDraft): Promise<void>;
  // A curated pair, or "custom" with any two colors. The one club change
  // a guest can make, in their own tab, to try it.
  setClubColors(clubId: string, colors: Club["colors"]): Promise<void>;
  deleteClub(clubId: string): Promise<void>;
  // Channels, the same way. Each rejects with `code: "23505"` when the
  // club already has a channel of that name.
  createChannel(clubId: string, draft: ChannelDraft): Promise<string>;
  joinChannel(channelId: string): Promise<void>;
  leaveChannel(channelId: string): Promise<void>;
  updateChannel(
    channelId: string,
    draft: Pick<ChannelDraft, "name" | "topic">,
  ): Promise<void>;
  addChannelMember(channelId: string, profileId: string): Promise<void>;
  deleteChannel(channelId: string): Promise<void>;
  // Meet-ups. Planning rejects with `code: "23505"` if the channel already
  // has one coming up.
  planMeetup(channelId: string, draft: MeetupDraft): Promise<void>;
  updateMeetup(meetupId: string, draft: MeetupDraft): Promise<void>;
  cancelMeetup(meetupId: string, reason: string): Promise<void>;
  // Says this person is going, or isn't. Doing either twice changes
  // nothing.
  setRsvp(
    meetup: Pick<Meetup, "id" | "channelId">,
    going: boolean,
    profileId: string,
  ): Promise<void>;
  updateProfile(draft: ProfileDraft): Promise<void>;
  // The DM with someone in a club, made if this is the first time.
  openDm(clubId: string, profileId: string): Promise<string>;
  // Starts the live events for everything in the snapshot. Returns how to
  // stop them. Called again with a newer snapshot, it moves to that one,
  // keeping what's still wanted.
  connect(snapshot: Snapshot, handlers: LiveHandlers): () => void;
  // Tells everyone this person has stopped using the app for a while, or
  // is back.
  setAway(away: boolean): void;
  // Tells the others in a channel that this person is typing, or stopped,
  // in the channel itself or in one of its threads.
  sendTyping(
    channelId: string,
    profileId: string,
    typing: boolean,
    parentId: string | null,
  ): void;
};
