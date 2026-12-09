"use client";

import { ChevronLeft, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { summarizeThreads } from "@/lib/chat/threads";
import type { Channel, Message } from "@/lib/chat/types";
import { useChat } from "./chat-provider";
import { Composer } from "./composer";
import { MessageSheet, type Acting } from "./message-actions";
import { plainBody } from "./message-body";
import { MessageRow, composerId, useMessageKeys } from "./message-list";
import { TypingLine } from "./typing-line";

// How close to the bottom still counts as following the replies.
const NEAR_BOTTOM = 120;

// A thread: the message it hangs from, then its replies, beside the
// conversation on wide screens, over it on narrower ones, and a screen of
// its own on phones.
export function ThreadPanel({
  channel,
  parentId,
  // Where closing goes: the conversation, without the thread.
  closeHref,
  // The conversation, in a sentence: "#routes", or a person's name.
  place,
}: {
  channel: Channel;
  parentId: string;
  closeHref: string;
  place: string;
}) {
  const router = useRouter();
  const messages = useChat((state) => state.messages[channel.id]);
  const history = useChat((state) => state.history[channel.id]);
  const loadOlder = useChat((state) => state.loadOlder);
  const titleId = useId();
  const parent = messages?.find(
    (m) => m.id === parentId && !m.parentId && !m.status,
  );

  // Opened from a link to a message further back than what's loaded: keep
  // loading until it turns up, or there's nothing older.
  useEffect(() => {
    if (!parent && history === "more") void loadOlder(channel.id);
  }, [parent, history, messages, channel.id, loadOlder]);

  return (
    <aside
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        // Escape closes the thread, unless something inside (suggestions,
        // a message) already used it.
        if (event.key === "Escape" && !event.defaultPrevented)
          router.replace(closeHref);
      }}
      className="absolute inset-0 z-30 flex min-h-0 flex-col bg-ground tablet:left-auto tablet:w-100 tablet:max-w-full tablet:shadow-lg tablet:ring-1 tablet:ring-rule wide:static wide:z-auto wide:flex-none wide:border-l wide:border-rule wide:shadow-none wide:ring-0"
    >
      <header className="flex min-h-14 shrink-0 items-center gap-2 bg-club px-2 text-on-club tablet:border-b tablet:border-rule tablet:bg-ground tablet:py-2 tablet:pr-2 tablet:pl-5 tablet:text-ink">
        <Link
          href={closeHref}
          replace
          data-thread-close
          aria-label="Back to the conversation"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm outline-offset-2 outline-accent focus-visible:outline-2 tablet:hidden"
        >
          <ChevronLeft size={24} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-display text-display-md leading-tight font-bold"
          >
            Thread
          </h2>
          <p className="truncate text-xs text-on-club-muted tablet:text-ink-2">
            {place}
          </p>
        </div>
        <Link
          href={closeHref}
          replace
          data-thread-close
          aria-label="Close thread"
          title="Close thread"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-sm text-ink-2 outline-offset-2 outline-club-ink hover:bg-card hover:text-ink focus-visible:outline-2 tablet:flex"
        >
          <X size={20} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </header>

      {parent ? (
        <Replies channel={channel} parent={parent} />
      ) : (
        <p role="status" className="p-6 text-center text-sm text-ink-2">
          {!messages || !history || history !== "done"
            ? "Loading the thread…"
            : "This thread isn't here any more."}
        </p>
      )}
    </aside>
  );
}

function Replies({ channel, parent }: { channel: Channel; parent: Message }) {
  const all = useChat((state) => state.messages[channel.id]);
  const profiles = useChat((state) => state.profiles);
  const channels = useChat((state) => state.channels);
  const myId = useChat((state) => state.me?.id);
  const threadReads = useChat((state) => state.threadReads);
  const readThread = useChat((state) => state.readThread);
  const [acting, setActing] = useState<Acting | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const landed = useRef(false);

  const replies = useMemo(
    () => (all ?? []).filter((m) => m.parentId === parent.id),
    [all, parent.id],
  );
  const rows = useMemo(() => [parent, ...replies], [parent, replies]);
  const keys = useMessageKeys(rows, {
    onEscape: () => document.getElementById(composerId(parent.id))?.focus(),
    onEnter: (clientId) => setActing({ clientId, view: "actions" }),
  });

  // Where this person had read up to when the thread opened: the "new"
  // line stays there while they read past it. Only for someone in the
  // thread; for anyone else nothing here was ever unread.
  const [marker] = useState(() => {
    const summary = summarizeThreads(all ?? [], myId, threadReads).get(
      parent.id,
    );
    return summary && summary.unread > 0 ? summary.seen : null;
  });
  const firstNew =
    marker === null
      ? undefined
      : replies.find(
          (m) => m.createdAt > marker && m.authorId !== myId && !m.status,
        )?.id;

  const sent = replies.filter((m) => !m.status);
  const newest = sent.at(-1);

  // Open and on screen is read: there's no scrolling past replies unseen
  // in a panel this size without meaning to.
  useEffect(() => {
    const read = () => {
      if (document.visibilityState === "visible")
        readThread(channel.id, parent.id);
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [newest?.id, channel.id, parent.id, readThread]);

  // Says where focus has landed, then reads out replies as they arrive.
  const preview = plainBody(parent.body, profiles, channels).slice(0, 80);
  const known = useRef<string | null>(null);
  useEffect(() => {
    const before = known.current;
    known.current = newest?.id ?? "";
    if (before === null) {
      setAnnouncement(`Thread: reply to ${preview}`);
      return;
    }
    if (!newest || newest.id === before || newest.authorId === myId) return;
    const name = profiles[newest.authorId]?.displayName ?? "Someone";
    setAnnouncement(`${name}: ${plainBody(newest.body, profiles, channels)}`);
    // Only a new reply is news.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newest?.id]);

  // Focus moves into the thread: to the composer with a mouse or trackpad,
  // and to the way back on a touch screen, where the composer would raise
  // the keyboard over the thread.
  useEffect(() => {
    const panel = scroller.current?.closest("aside");
    const field = document.getElementById(composerId(parent.id));
    if (field && window.matchMedia("(pointer: fine)").matches) field.focus();
    else
      [...(panel?.querySelectorAll<HTMLElement>("[data-thread-close]") ?? [])]
        .find((element) => element.offsetParent)
        ?.focus();
  }, [parent.id]);

  // Land on the "new" line if there is one, or else the newest reply, and
  // follow the replies from there unless the reader has scrolled up.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (!landed.current) {
      landed.current = true;
      const line = element.querySelector<HTMLElement>("[data-new-line]");
      if (line) {
        element.scrollTop =
          line.getBoundingClientRect().top -
          element.getBoundingClientRect().top -
          48;
        return;
      }
    }
    if (nearBottom.current) element.scrollTop = element.scrollHeight;
  }, [replies.length]);

  const count = sent.length;
  return (
    <>
      <div
        ref={scroller}
        onScroll={(event) => {
          const element = event.currentTarget;
          nearBottom.current =
            element.scrollHeight - element.scrollTop - element.clientHeight <
            NEAR_BOTTOM;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-2 [overflow-anchor:none] tablet:px-5"
      >
        <ol aria-label="Thread" {...keys.props}>
          {rows.map((message, index) => (
            <MessageRowWithCount
              key={message.clientId}
              // The count sits between the message and its replies.
              count={index === 1 ? count : null}
            >
              <MessageRow
                message={message}
                // The parent stands alone: a reply never groups under it.
                previous={index > 1 ? rows[index - 1] : undefined}
                firstNew={message.id === firstNew}
                tabStop={message.clientId === keys.tabStop}
                canReact={channel.isMember}
                acting={acting?.clientId === message.clientId}
                onAct={(view) =>
                  setActing({ clientId: message.clientId, view })
                }
                plain
              />
            </MessageRowWithCount>
          ))}
        </ol>
        {count === 0 && (
          <p className="px-1 pt-4 text-sm text-ink-2">
            No replies yet. {channel.isMember && "Yours would be the first."}
          </p>
        )}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <MessageSheet
        message={
          (acting &&
            rows.find((m) => m.clientId === acting.clientId && !m.status)) ||
          null
        }
        view={acting?.view ?? "actions"}
        canReact={channel.isMember}
        onView={(view) => setActing((now) => now && { ...now, view })}
        onClose={() => setActing(null)}
      />
      {channel.isMember ? (
        <>
          <TypingLine place={parent.id} dense />
          <Composer channelId={channel.id} parentId={parent.id} to="thread" />
        </>
      ) : (
        <p className="shrink-0 border-t border-rule bg-card px-4 py-3 text-sm text-ink">
          Join #{channel.name} to reply.
        </p>
      )}
    </>
  );
}

// Puts "3 replies" between the message and its first reply.
function MessageRowWithCount({
  count,
  children,
}: {
  count: number | null;
  children: React.ReactNode;
}) {
  return (
    <>
      {count !== null && count > 0 && (
        <li className="flex items-center gap-3 pt-3 pb-1">
          <span className="font-display text-display-xs text-ink-3 uppercase">
            {count} {count === 1 ? "reply" : "replies"}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-rule" />
        </li>
      )}
      {children}
    </>
  );
}
