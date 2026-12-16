"use client";

import { meetupWhen } from "@/lib/chat/meetup-time";
import {
  BellOff,
  Hash,
  Lock,
  LogOut,
  MessagesSquare,
  Palette,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import Link from "next/link";
import {
  useParams,
  useRouter,
  useSelectedLayoutSegment,
} from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/actions";
import { UsualsMark } from "@/components/usuals-mark";
import { badges } from "@/lib/chat/notify";
import { openSearch } from "./message-search";
import type { Club } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useBasePath, useChat, useIsGuest } from "./chat-provider";
import { Crest } from "./crest";
import { PresenceMark } from "./presence";
import { clubTheme } from "./club-style";
import { openQuickSwitcher } from "./quick-switcher";
import { ThemeModeControl } from "./theme-mode";
import { useNow } from "./use-now";

// A count in a circle. The min-width keeps a changing figure from moving
// what's beside it.
const badge =
  "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs-strong";

// The layout in DESIGN.md: switcher, channel list, conversation. On phones
// it's one screen at a time: the list, or the conversation.
export function ClubShell({ children }: { children: ReactNode }) {
  const { clubId, channelId } = useParams<{
    clubId: string;
    channelId?: string;
  }>();
  const basePath = useBasePath();
  const guest = useIsGuest();
  const club = useChat((state) => state.clubs.find((c) => c.id === clubId));
  // On phones, the list is the club's own page; anything inside the club
  // (a conversation, its settings) takes the whole screen.
  const inConversation = useSelectedLayoutSegment() !== null;

  if (!club) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-base text-ink">
          This club doesn&apos;t exist, or you&apos;re not in it.
        </p>
        <Link
          href={basePath}
          className="font-semibold text-club-ink underline underline-offset-2"
        >
          Back to your clubs
        </Link>
      </main>
    );
  }

  return (
    <div
      {...clubTheme(club.colors)}
      // A guest's app sits under the guest banner, in what's left.
      className={`flex flex-col bg-ground tablet:flex-row ${guest ? "min-h-0 flex-1" : "h-dvh"}`}
    >
      <div
        className={`min-h-0 flex-1 flex-col tablet:flex tablet:flex-none tablet:flex-row ${inConversation ? "hidden" : "flex"}`}
      >
        <ClubSwitcher currentId={club.id} />
        <ChannelList club={club} currentChannelId={channelId} />
      </div>
      <div
        className={`min-h-0 min-w-0 flex-1 flex-col tablet:flex ${inConversation ? "flex" : "hidden"}`}
      >
        {children}
      </div>
    </div>
  );
}

function ClubSwitcher({ currentId }: { currentId: string }) {
  const clubs = useChat((state) => state.clubs);
  const channels = useChat((state) => state.channels);
  const unread = useChat((state) => state.unread);
  const meetups = useChat((state) => state.meetups);
  const now = useNow(60_000);
  const basePath = useBasePath();
  const guest = useIsGuest();

  return (
    <nav
      aria-label="Your clubs"
      className="flex shrink-0 items-center gap-3 bg-shell px-4 py-3 text-shell-text tablet:w-switcher tablet:flex-col tablet:px-0 tablet:py-4"
    >
      <UsualsMark className="h-[2.125rem] w-[2.125rem] shrink-0" />
      <span
        aria-hidden="true"
        className="h-8 w-px bg-shell-line tablet:h-px tablet:w-8"
      />
      <ul className="flex gap-3 tablet:flex-col">
        {clubs.map((club) => {
          const current = club.id === currentId;
          const mine = channels.filter((c) => c.clubId === club.id);
          // What each channel's own setting lets through; a muted one
          // never reaches the club's tile.
          const heard = mine
            .map((c) => badges(unread[c.id]))
            .filter((b) => b.carries);
          const hasUnread = heard.some((b) => b.count > 0 || b.threads > 0);
          // A mention is the louder of the two: a count, not a dot.
          const mentions = heard.reduce((sum, b) => sum + b.mentions, 0);
          // The club's next meet-up, from the channels this person can see.
          const next = mine
            .map((c) => meetups[c.id])
            .filter(
              (m) => m && !m.canceledReason && Date.parse(m.startsAt) > now,
            )
            .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
          const when = next && meetupWhen(next.startsAt, next.timeZone, now);
          return (
            <li
              key={club.id}
              className="relative flex flex-col items-center gap-1"
            >
              {current && (
                <span
                  aria-hidden="true"
                  className="absolute bg-white max-tablet:inset-x-2 max-tablet:-bottom-3 max-tablet:h-1 max-tablet:rounded-t-full tablet:inset-y-2 tablet:-left-4 tablet:w-1 tablet:rounded-r-full"
                />
              )}
              <Link
                href={`${basePath}/${club.id}`}
                aria-label={`${
                  mentions > 0
                    ? `${club.name}, ${mentions} ${mentions === 1 ? "mention" : "mentions"}`
                    : hasUnread
                      ? `${club.name}, unread messages`
                      : club.name
                }${when ? `. Next meet-up: ${when.spoken}` : ""}`}
                aria-current={current ? "true" : undefined}
                {...clubTheme(club.colors)}
                className={`flex h-11 w-11 items-center justify-center rounded-lg bg-club text-accent outline-offset-2 outline-white focus-visible:outline-2 ${current ? "ring-2 ring-accent" : ""}`}
              >
                <Crest crest={club.crest} size={22} />
              </Link>
              {/* "TONIGHT 19:00" on the day, "FRI 13 NOV" before it. */}
              {when && (
                <span
                  aria-hidden="true"
                  className="w-14 text-center font-display text-display-2xs text-shell-text uppercase"
                >
                  {when.day}{" "}
                  <span className="whitespace-nowrap">
                    {when.state === "today" ? when.time : when.date}
                  </span>
                </span>
              )}
              {mentions > 0 ? (
                <span
                  aria-hidden="true"
                  className={`${badge} absolute -top-1.5 -right-1.5 bg-accent text-on-accent ring-2 ring-shell`}
                  {...clubTheme(club.colors)}
                >
                  {mentions > 99 ? "99+" : mentions}
                </span>
              ) : (
                hasUnread && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-white ring-2 ring-shell"
                  />
                )
              )}
            </li>
          );
        })}
      </ul>
      {/* Guests can't start a club: for them this is the way to sign up. */}
      <Link
        href={guest ? "/sign-up" : `${basePath}/new`}
        aria-label={guest ? "Sign up to start a club" : "Start a club"}
        title={guest ? "Sign up to start a club" : "Start a club"}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-shell-line text-shell-text outline-offset-2 outline-white transition-colors duration-(--motion) ease-out hover:border-shell-text focus-visible:outline-2"
      >
        <Plus size={22} strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </nav>
  );
}

function ChannelList({
  club,
  currentChannelId,
}: {
  club: Club;
  currentChannelId?: string;
}) {
  const basePath = useBasePath();
  const me = useChat((state) => state.me);
  const myPresence = useChat(
    (state) => state.presence[state.me?.id ?? ""] ?? "offline",
  );
  const guest = useIsGuest();
  const allChannels = useChat((state) => state.channels);
  const unread = useChat((state) => state.unread);
  // The channels this person is in. The rest are in All channels.
  const channels = allChannels.filter(
    (c) => c.clubId === club.id && c.isMember && !c.isDm,
  );
  const members = club.memberIds.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-club text-on-club-muted tablet:w-rail tablet:flex-none">
      <header className="flex items-center gap-3 px-4 pt-5 pb-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-club">
          <Crest crest={club.crest} size={22} />
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-display-md text-on-club">
            {club.name}
          </h1>
          <p className="text-sm">
            {members} {members === 1 ? "member" : "members"}
          </p>
        </div>
        {guest && (
          <Link
            href={`${basePath}/${club.id}/theme`}
            aria-label="Try a theme for this club"
            title="Try a theme for this club"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-9 tablet:w-9"
          >
            <Palette size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
        {!guest && (
          <Link
            href={`${basePath}/${club.id}/settings`}
            aria-label="Club settings and invite link"
            title="Club settings and invite link"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-9 tablet:w-9"
          >
            <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        )}
      </header>

      {/* The shortcut's visible twin: nothing here is keyboard-only. */}
      <div className="px-2 pb-1">
        <button
          type="button"
          onClick={openQuickSwitcher}
          aria-keyshortcuts="Control+K Meta+K"
          className="flex h-11 w-full items-center gap-2 rounded-sm bg-club-deep px-2 text-left text-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:text-on-club focus-visible:outline-2 tablet:h-8"
        >
          <Search size={16} strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Jump to…</span>
          <kbd
            aria-hidden="true"
            className="hidden font-text text-xs desktop:inline"
          >
            {/* Only ever rendered in the browser, once the data is in. */}
            {/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"}
          </kbd>
        </button>
        <button
          type="button"
          onClick={openSearch}
          className="mt-0.5 flex h-11 w-full items-center gap-2 rounded-sm px-2 text-left text-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-8"
        >
          <MessagesSquare size={16} strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Search messages</span>
        </button>
      </div>

      <nav
        aria-label={club.name}
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-4"
      >
        <h2 className="px-2 pt-3 pb-2 font-display text-display-2xs uppercase">
          Channels
        </h2>
        {channels.length === 0 && (
          <p className="px-2 py-2 text-sm">
            You&apos;re not in any channels here yet.
          </p>
        )}
        <ul className="flex flex-col gap-0.5">
          {channels.map((channel) => {
            const current = channel.id === currentChannelId;
            const Icon = channel.isPrivate ? Lock : Hash;
            // Threads are the ones this person is in, with replies they
            // haven't read. The channel's setting decides what shows.
            const { count, mentions, threads, notify } = badges(
              unread[channel.id],
            );
            return (
              <li key={channel.id}>
                <Link
                  href={`${basePath}/${club.id}/${channel.id}`}
                  aria-current={current ? "page" : undefined}
                  className={`flex h-11 items-center gap-2 rounded-sm px-2 text-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out focus-visible:outline-2 tablet:h-8 ${
                    current
                      ? "bg-club-active font-semibold text-on-club"
                      : count > 0 || threads > 0 || mentions > 0
                        ? "font-semibold text-on-club hover:bg-club-deep"
                        : "hover:bg-club-deep"
                  }`}
                >
                  <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                  {channel.isPrivate && (
                    <span className="sr-only">private</span>
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    {channel.name}
                  </span>
                  {notify === "muted" && (
                    <>
                      <span className="sr-only">, muted</span>
                      <BellOff
                        size={14}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="shrink-0 text-on-club-muted"
                      />
                    </>
                  )}
                  {threads > 0 && (
                    // Quieter than a count: a dot, for replies in a
                    // thread you're in.
                    <>
                      <span className="sr-only">, new thread replies</span>
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-on-club"
                      />
                    </>
                  )}
                  {/* A mention is the loud one: the accent, and an @. It
                      shows whatever the channel is set to. */}
                  {mentions > 0 && (
                    <>
                      <span className="sr-only">
                        , {mentions} {mentions === 1 ? "mention" : "mentions"}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`${badge} bg-accent text-on-accent`}
                      >
                        @{mentions}
                      </span>
                    </>
                  )}
                  {count > 0 && (
                    <>
                      <span className="sr-only">, {count} unread</span>
                      <span
                        aria-hidden="true"
                        className={`${badge} bg-club-deep text-on-club ring-1 ring-on-club-muted`}
                      >
                        {count > 99 ? "99+" : count}
                      </span>
                    </>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        {/* Every other channel in the club, and the way to start one. */}
        {!guest && (
          <Link
            href={`${basePath}/${club.id}/channels`}
            className="mt-0.5 flex h-11 items-center gap-2 rounded-sm px-2 text-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-8"
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Browse channels
          </Link>
        )}

        <DmList club={club} currentChannelId={currentChannelId} />
        <MemberList club={club} />
      </nav>

      {me && (
        <footer className="flex items-center gap-3 border-t border-club-active px-4 py-3">
          {/* How you look to everyone else right now. */}
          <span className="relative shrink-0" data-presence={myPresence}>
            <Avatar
              seed={me.avatarSeed}
              url={me.avatarUrl}
              className="h-8 w-8"
            />
            <PresenceMark presence={myPresence} />
            <span className="sr-only">You&apos;re {myPresence}.</span>
          </span>
          <ThemeModeControl />
          {guest ? (
            <>
              {/* Always on screen: this is a guest view, and it isn't kept. */}
              <p className="min-w-0 flex-1 text-xs">
                <span className="block truncate text-sm font-semibold text-on-club">
                  {me.displayName}
                </span>
                Nothing here is saved
              </p>
              <Link
                href="/sign-up"
                className="flex h-11 shrink-0 items-center rounded-sm px-3 text-sm font-semibold text-on-club underline underline-offset-2 outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep focus-visible:outline-2 tablet:h-9"
              >
                Sign up
              </Link>
            </>
          ) : (
            <>
              <Link
                href={`${basePath}/settings`}
                title="Your profile"
                className="flex h-11 min-w-0 flex-1 items-center rounded-sm px-1 text-sm font-semibold text-on-club outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep focus-visible:outline-2 tablet:h-9"
              >
                <span className="truncate">{me.displayName}</span>
                <span className="sr-only">: your profile</span>
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  aria-label="Sign out"
                  title="Sign out"
                  className="flex h-11 w-11 items-center justify-center rounded-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-9 tablet:w-9"
                >
                  <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </form>
            </>
          )}
        </footer>
      )}
    </div>
  );
}

// This person's DMs in the club, the most recent first. One appears once
// something has been said in it, so opening a DM by mistake leaves no trace.
function DmList({
  club,
  currentChannelId,
}: {
  club: Club;
  currentChannelId?: string;
}) {
  const basePath = useBasePath();
  const myId = useChat((state) => state.me?.id);
  const channels = useChat((state) => state.channels);
  const unread = useChat((state) => state.unread);
  const profiles = useChat((state) => state.profiles);
  const presence = useChat((state) => state.presence);

  const dms = channels
    .filter((c) => c.clubId === club.id && c.isDm && c.isMember)
    .map((channel) => ({
      channel,
      other: profiles[channel.memberIds.find((id) => id !== myId) ?? ""],
      // In a DM a thread's replies can only be for you: count them in.
      count:
        (unread[channel.id]?.count ?? 0) + (unread[channel.id]?.threads ?? 0),
    }))
    .filter(
      ({ channel, other, count }) =>
        // Someone who has left the club takes their DM with them.
        other !== undefined &&
        club.memberIds.includes(other.id) &&
        (channel.lastMessageAt !== null ||
          count > 0 ||
          channel.id === currentChannelId),
    )
    .sort((a, b) =>
      (b.channel.lastMessageAt ?? "").localeCompare(
        a.channel.lastMessageAt ?? "",
      ),
    );

  return (
    <>
      <h2 className="px-2 pt-6 pb-2 font-display text-display-2xs uppercase">
        Direct messages
      </h2>
      {dms.length === 0 ? (
        <p className="px-2 pb-1 text-sm">
          Pick someone under Members to message them.
        </p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {dms.map(({ channel, other, count }) => {
            const current = channel.id === currentChannelId;
            const status = presence[other.id] ?? "offline";
            return (
              <li key={channel.id}>
                <Link
                  href={`${basePath}/${club.id}/${channel.id}`}
                  aria-current={current ? "page" : undefined}
                  className={`flex h-11 items-center gap-2 rounded-sm px-2 text-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out focus-visible:outline-2 tablet:h-8 ${
                    current
                      ? "bg-club-active font-semibold text-on-club"
                      : count > 0
                        ? "font-semibold text-on-club hover:bg-club-deep"
                        : "hover:bg-club-deep"
                  }`}
                >
                  <span className="relative shrink-0">
                    <Avatar
                      seed={other.avatarSeed}
                      url={other.avatarUrl}
                      className="h-5 w-5 rounded-xs"
                    />
                    <PresenceMark presence={status} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {other.displayName}
                  </span>
                  <span className="sr-only">
                    , {status}
                    {count > 0 && `, ${count} unread`}
                  </span>
                  {count > 0 && (
                    <span
                      aria-hidden="true"
                      className={`${badge} bg-accent text-on-accent`}
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

// Who's in the club, with the people who are around first. Presence has a
// shape as well as a color, and is in each person's accessible name.
// Picking someone opens your DM with them.
function MemberList({ club }: { club: Club }) {
  const router = useRouter();
  const basePath = useBasePath();
  const myId = useChat((state) => state.me?.id);
  const profiles = useChat((state) => state.profiles);
  const presence = useChat((state) => state.presence);
  const openDm = useChat((state) => state.openDm);
  const [opening, setOpening] = useState<string>();
  const [failed, setFailed] = useState(false);

  const members = club.memberIds
    .map((id) => profiles[id])
    .filter((profile) => profile !== undefined)
    .map((profile) => ({
      ...profile,
      presence: presence[profile.id] ?? "offline",
    }))
    .sort(
      (a, b) =>
        Number(a.presence === "offline") - Number(b.presence === "offline") ||
        a.displayName.localeCompare(b.displayName),
    );

  async function message(profileId: string) {
    if (opening) return;
    setOpening(profileId);
    setFailed(false);
    try {
      const id = await openDm(club.id, profileId);
      router.push(`${basePath}/${club.id}/${id}`);
    } catch {
      setFailed(true);
    } finally {
      setOpening(undefined);
    }
  }

  return (
    <>
      <h2 className="px-2 pt-6 pb-2 font-display text-display-2xs uppercase">
        Members
      </h2>
      <p role="alert" className="px-2 text-sm text-on-club">
        {failed && "Couldn't open that conversation. Try again."}
      </p>
      <ul className="flex flex-col gap-0.5">
        {members.map((member) => {
          const row = (
            <>
              <span className="relative shrink-0">
                <Avatar
                  seed={member.avatarSeed}
                  url={member.avatarUrl}
                  className="h-5 w-5 rounded-xs"
                />
                <PresenceMark presence={member.presence} />
              </span>
              <span className="truncate">{member.displayName}</span>
            </>
          );
          const tone = member.presence === "offline" ? "" : "text-on-club";
          return (
            <li key={member.id}>
              {member.id === myId ? (
                <div
                  className={`flex h-11 items-center gap-2 px-2 text-sm tablet:h-8 ${tone}`}
                >
                  {row}
                  <span className="shrink-0">(you)</span>
                  <span className="sr-only">, {member.presence}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => message(member.id)}
                  aria-busy={opening === member.id}
                  aria-label={`Message ${member.displayName}, ${member.presence}`}
                  className={`flex h-11 w-full items-center gap-2 rounded-sm px-2 text-left text-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-8 ${tone}`}
                >
                  {row}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
