"use client";

import { ChevronLeft, Hash, Lock, Search, Users } from "lucide-react";
import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { Suspense, use, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { badges } from "@/lib/chat/notify";
import type { Channel } from "@/lib/chat/types";
import { Announcer } from "./announcer";
import { Avatar } from "./avatar";
import { useBasePath, useChat, useIsGuest } from "./chat-provider";
import { Composer } from "./composer";
import { ConnectionBar } from "./connection-bar";
import { MeetupRow } from "./meetup-row";
import { PresenceMark } from "./presence";
import { MessageList } from "./message-list";
import { openSearch } from "./message-search";
import { NotifyControl } from "./notify-control";
import { ThreadPanel } from "./thread";
import { TypingLine } from "./typing-line";

// Next.js keeps the pages you've left mounted but hidden, so each channel
// keeps its scroll position and draft. That's why the channel comes from
// this page's own params, not from the URL, which changes under it.
export function Conversation({
  params,
}: {
  params: Promise<{ clubId: string; channelId: string }>;
}) {
  const { clubId, channelId } = use(params);
  const basePath = useBasePath();
  const guest = useIsGuest();
  const channel = useChat((state) =>
    state.channels.find((c) => c.id === channelId && c.clubId === clubId),
  );
  const openChannel = useChat((state) => state.openChannel);
  // In a DM, the other person: the conversation goes by their name.
  const status = useChat(
    (state) =>
      state.presence[
        channel?.memberIds.find((id) => id !== state.me?.id) ?? ""
      ] ?? "offline",
  );
  const other = useChat((state) =>
    channel?.isDm
      ? state.profiles[
          channel.memberIds.find((id) => id !== state.me?.id) ?? ""
        ]
      : undefined,
  );
  // What's waiting in the club's other channels, for the way back on phones.
  const elsewhere = useChat((state) =>
    state.channels.reduce(
      (sum, c) =>
        c.clubId === clubId && c.id !== channelId
          ? // A muted channel never calls you back.
            sum +
            (badges(state.unread[c.id]).carries
              ? badges(state.unread[c.id]).count +
                badges(state.unread[c.id]).mentions
              : 0)
          : sum,
      0,
    ),
  );

  useEffect(() => {
    if (channel) void openChannel(channel.id);
  }, [channel, openChannel]);

  if (!channel) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-base text-ink">
          This channel doesn&apos;t exist, or you&apos;re not in it.
        </p>
        <Link
          href={`${basePath}/${clubId}`}
          className="font-semibold text-club-ink underline underline-offset-2"
        >
          Back to channels
        </Link>
      </main>
    );
  }

  const Icon = channel.isPrivate ? Lock : Hash;
  const members = channel.memberIds.length;
  // Someone who has left the club leaves their side of the DM behind.
  const person = other?.displayName ?? "a former member";

  const here = `${basePath}/${clubId}/${channelId}`;

  return (
    // The thread, when one's open, is a column beside the conversation.
    <div
      className="relative flex min-h-0 flex-1"
      data-conversation={channel.id}
    >
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* A club-colored bar on phones; the plain header from tablets up. */}
        <header className="flex min-h-14 shrink-0 items-center gap-2 bg-club px-2 text-on-club tablet:min-h-0 tablet:items-baseline tablet:gap-3 tablet:border-b tablet:border-rule tablet:bg-ground tablet:px-6 tablet:py-4 tablet:text-ink desktop:px-8">
          <Link
            href={`${basePath}/${clubId}`}
            aria-label={
              elsewhere > 0
                ? `Back to channels, ${elsewhere} unread`
                : "Back to channels"
            }
            className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-sm pr-1 outline-offset-2 outline-accent focus-visible:outline-2 tablet:hidden"
          >
            <ChevronLeft size={24} strokeWidth={1.75} aria-hidden="true" />
            {elsewhere > 0 && (
              <span
                aria-hidden="true"
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs-strong text-on-accent"
              >
                {elsewhere > 99 ? "99+" : elsewhere}
              </span>
            )}
          </Link>
          <h1 className="flex min-w-0 items-center gap-1.5 font-display text-[1.5rem] leading-[1.3] font-bold tablet:text-[1.875rem] desktop:text-display-lg">
            {channel.isDm ? (
              <>
                {other && (
                  <span className="relative flex shrink-0">
                    <Avatar
                      seed={other.avatarSeed}
                      url={other.avatarUrl}
                      className="h-[1em] w-[1em] rounded-xs"
                    />
                    <span className="max-tablet:hidden">
                      <PresenceMark presence={status} on="ground" />
                    </span>
                    <span className="tablet:hidden">
                      <PresenceMark presence={status} />
                    </span>
                  </span>
                )}
                <span className="sr-only">Direct message with</span>
                <span className="truncate">{person}</span>
              </>
            ) : (
              <>
                <Icon
                  aria-hidden="true"
                  strokeWidth={2.25}
                  className="h-[0.7em] w-[0.7em] shrink-0 text-accent tablet:text-club-ink"
                />
                {channel.isPrivate && <span className="sr-only">private</span>}
                <span className="truncate">{channel.name}</span>
              </>
            )}
          </h1>
          {/* Written out: on the ground, the mark alone is too faint. */}
          {channel.isDm && other && (
            <p className="shrink-0 text-sm text-on-club capitalize tablet:text-ink-2">
              {status}
            </p>
          )}
          {channel.topic && (
            <p className="hidden min-w-0 flex-1 truncate text-sm text-ink-2 desktop:block">
              {channel.topic}
            </p>
          )}
          {/* Search is in the channel list too, but on a phone that's a
            screen away. */}
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search messages in this club"
            title="Search messages"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep focus-visible:outline-2 tablet:h-9 tablet:w-9 tablet:text-ink-2 tablet:outline-club-ink tablet:hover:bg-card tablet:hover:text-ink"
          >
            <Search size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          {/* A DM is always for you: there's nothing to turn down. */}
          {!channel.isDm && <NotifyControl channel={channel} />}
          {/* Guests can't change anything a channel's own page offers, and a
            DM has nothing to change. */}
          {!guest && !channel.isDm && (
            <Link
              href={`${basePath}/${clubId}/${channelId}/details`}
              aria-label={`About this channel, ${members} ${members === 1 ? "member" : "members"}`}
              title="About this channel"
              className={`flex h-11 shrink-0 items-center gap-1.5 self-center rounded-sm px-2 text-sm-strong outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep focus-visible:outline-2 tablet:h-9 tablet:text-ink-2 tablet:outline-club-ink tablet:hover:bg-card tablet:hover:text-ink`}
            >
              <Users size={20} strokeWidth={1.75} aria-hidden="true" />
              <span aria-hidden="true">{members}</span>
            </Link>
          )}
        </header>

        {/* A DM is two people: they don't need a fixture board. */}
        {!channel.isDm && <MeetupRow channel={channel} />}

        {/* The bar lies over the top of the list, so it never moves it. */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ConnectionBar />
          <MessageList
            channelId={channel.id}
            label={
              channel.isDm
                ? `your conversation with ${person}`
                : `#${channel.name}`
            }
            threadHref={(id) => `${here}?thread=${id}`}
          />
        </div>
        <Announcer channelId={channel.id} />
        {channel.isMember ? (
          <>
            <TypingLine place={channel.id} />
            <Composer
              channelId={channel.id}
              to={channel.isDm ? person : `#${channel.name}`}
            />
          </>
        ) : (
          <JoinBar channelId={channel.id} channelName={channel.name} />
        )}
      </main>
      {/* Reads the address, which Next.js only has in the browser. */}
      <Suspense>
        <ThreadSlot
          channel={channel}
          closeHref={here}
          place={channel.isDm ? person : `#${channel.name}`}
        />
        <Reveal channelId={channel.id} />
      </Suspense>
    </div>
  );
}

// How long a message found by search stays marked once it's in view.
const FOUND_FOR = 2500;
// Long enough for the channel to land on its newest message first, and for
// a thread named in the address to open.
const SETTLE = 120;

// Opens a message in context when the address names one (?m=<message id>),
// as a search result does: loads back to it if it's older than what's
// here, scrolls it into view, puts focus on it and marks it for a moment.
// For a reply, the address names its thread too, and it's found in there.
function Reveal({ channelId }: { channelId: string }) {
  const params = useParams<{ channelId?: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // A channel that's been left is still mounted, hidden.
  const here = params.channelId === channelId;
  const target = here ? search.get("m") : null;
  const thread = here ? search.get("thread") : null;
  // A reply is on screen once its thread's first message is loaded, and
  // that's always the older of the two.
  const anchor = thread ?? target;
  const loaded = useChat(
    (state) =>
      anchor !== null &&
      Boolean(state.messages[channelId]?.some((m) => m.id === anchor)),
  );
  const history = useChat((state) => state.history[channelId]);
  const loadOlder = useChat((state) => state.loadOlder);

  useEffect(() => {
    if (!target || !history) return;
    if (!loaded && history === "more") {
      void loadOlder(channelId);
      return;
    }
    if (!loaded && history === "loading") return;

    const timer = setTimeout(() => {
      const row = document.querySelector<HTMLElement>(
        `[data-conversation="${CSS.escape(channelId)}"] [data-id="${CSS.escape(target)}"]`,
      );
      if (row) {
        row.scrollIntoView({ block: "center" });
        row.focus({ preventScroll: true });
        row.dataset.found = "";
        setTimeout(() => delete row.dataset.found, FOUND_FOR);
      }
      // Done, or it's gone: either way the address stops asking.
      router.replace(thread ? `${pathname}?thread=${thread}` : pathname, {
        scroll: false,
      });
    }, SETTLE);
    return () => clearTimeout(timer);
  }, [target, thread, loaded, history, channelId, loadOlder, router, pathname]);

  return null;
}

// The open thread, if the address names one (?thread=<message id>). Being
// in the address means the browser's back button closes it, which is what
// a phone's back gesture should do, and a thread can be linked to.
function ThreadSlot({
  channel,
  closeHref,
  place,
}: {
  channel: Channel;
  closeHref: string;
  place: string;
}) {
  const params = useParams<{ channelId?: string }>();
  const search = useSearchParams();
  // A channel that's been left is still mounted, hidden: the address isn't
  // about it any more.
  const threadId =
    params.channelId === channel.id ? search.get("thread") : null;

  // Closing puts focus back on the thread's summary, or on its message if
  // it never got a reply.
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (threadId) {
      last.current = threadId;
      return;
    }
    const id = last.current && CSS.escape(last.current);
    last.current = null;
    if (id)
      (
        document.querySelector<HTMLElement>(`[data-thread-summary="${id}"]`) ??
        document.querySelector<HTMLElement>(`[data-id="${id}"]`)
      )?.focus();
  }, [threadId]);

  if (!threadId) return null;
  return (
    <ThreadPanel
      key={threadId}
      channel={channel}
      parentId={threadId}
      closeHref={closeHref}
      place={place}
    />
  );
}

// A public channel you haven't joined: you can read it, and join to talk.
function JoinBar({
  channelId,
  channelName,
}: {
  channelId: string;
  channelName: string;
}) {
  const joinChannel = useChat((state) => state.joinChannel);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-rule bg-card px-4 py-3 tablet:px-6 desktop:px-8">
      <p className="text-sm text-ink" role={failed ? "alert" : undefined}>
        {failed
          ? "Couldn't join. Check your connection and try again."
          : `You're reading #${channelName}. Join it to post, and to see it in your list.`}
      </p>
      <Button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setFailed(false);
          try {
            await joinChannel(channelId);
          } catch {
            setFailed(true);
          } finally {
            setPending(false);
          }
        }}
      >
        {pending ? "Joining…" : "Join channel"}
      </Button>
    </div>
  );
}
