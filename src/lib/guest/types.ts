import type {
  Channel,
  ChatEvent,
  Club,
  Meetup,
  Message,
  Presence,
  Profile,
} from "@/lib/chat/types";

// A scripted event, `at` seconds after the guest arrives. A scripted
// message gets its time when it plays.
export type ScriptEvent = {
  at: number;
  event:
    | Exclude<ChatEvent, { type: "message" }>
    | { type: "message"; message: Omit<Message, "createdAt"> };
};

// What the browser gets for guest mode: the sample data already cut down to
// what the guest may see, in the shapes the app works in.
export type GuestData = {
  // The moment the sample data is written around. Every time in it is
  // moved by the gap between this and the guest's arrival.
  now: string;
  me: Profile;
  profiles: Profile[];
  // Anyone missing is offline.
  presence: Record<string, Presence>;
  clubs: Club[];
  channels: Channel[];
  // Private channels the guest isn't in: an id and nothing else.
  hiddenChannelIds: string[];
  // Where the guest has read up to, by channel. A channel that's missing
  // is all read.
  lastReadAt: Record<string, string>;
  messages: Message[];
  // Each channel's meet-up, for the channels the guest is in.
  meetups: Meetup[];
  script: ScriptEvent[];
};
