"use client";

import { ArrowDown, CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { Message } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useChat } from "./chat-provider";
import {
  ActionBar,
  MessageSheet,
  Reactions,
  type Acting,
} from "./message-actions";
import { LinkPreviewCard } from "./link-preview";
import { MessagePhoto } from "./photo";
import { MessageBody } from "./message-body";
import { summarizeThreads, type ThreadSummary } from "@/lib/chat/threads";

const GROUP_WINDOW = 5 * 60 * 1000;
// How close to the bottom still counts as reading the newest messages.
const NEAR_BOTTOM = 120;
// How close to the top starts loading the page before.
const NEAR_TOP = 400;
// How long a finger rests on a message before its actions open, and how
// far it can drift in that time and still count as resting.
const HOLD = 500;
const HOLD_DRIFT = 10;
// The space left above the "new" line when a channel opens on it.
const NEW_LINE_GAP = 48;

const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});
const dayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

// The composer's id, for moving focus to it.
export const composerId = (channelId: string) => `composer-${channelId}`;

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

function relativeDay(date: Date) {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(date) === dayKey(today)) return "Today";
  if (dayKey(date) === dayKey(yesterday)) return "Yesterday";
  return null;
}

export function MessageList({
  channelId,
  label,
  threadHref,
}: {
  channelId: string;
  // Where a message's thread opens.
  threadHref(messageId: string): string;
  // What the conversation is called in a sentence: "#routes", or "your
  // conversation with Fran Whitlock".
  label: string;
}) {
  const router = useRouter();
  const all = useChat((state) => state.messages[channelId]);
  const threadReads = useChat((state) => state.threadReads);
  const history = useChat((state) => state.history[channelId]);
  const loadOlder = useChat((state) => state.loadOlder);
  const enterChannel = useChat((state) => state.enterChannel);
  const setReading = useChat((state) => state.setReading);
  const myId = useChat((state) => state.me?.id);
  // Where the "new" line goes, and how many times this channel has come on
  // screen (each time, the view lands again).
  const marker = useChat((state) => state.markers[channelId]);
  const entry = useChat((state) => state.entries[channelId]);
  const unread = useChat((state) => state.unread[channelId]?.count ?? 0);
  const reading = useChat((state) => state.reading === channelId);
  // Reading a public channel without joining it means looking, not reacting.
  const canReact = useChat(
    (state) => state.channels.find((c) => c.id === channelId)?.isMember,
  );
  const [acting, setActing] = useState<Acting | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  // The list's height the last time it was drawn, to hold the reader's
  // place when older messages are added above them.
  const lastHeight = useRef(0);

  // Replies live in their thread; the channel shows a summary of each on
  // the message it hangs from.
  const messages = useMemo(() => all?.filter((m) => !m.parentId), [all]);
  const newest = messages?.at(-1)?.id;
  const oldest = all?.[0]?.id;
  const ready = Boolean(messages && history);
  const keys = useMessageKeys(messages, {
    onEscape: () => document.getElementById(composerId(channelId))?.focus(),
    onEnter: (clientId) => setActing({ clientId, view: "actions" }),
  });
  const summaries = useMemo(
    () => summarizeThreads(all ?? [], myId, threadReads),
    [all, myId, threadReads],
  );
  // The first message from someone else after the read position.
  const firstNew =
    marker && messages
      ? messages.find(
          (m) => m.createdAt > marker && m.authorId !== myId && !m.status,
        )?.id
      : undefined;

  // Tells the store whether the newest message is on screen in a tab
  // someone can see. That's what counts as having read the channel.
  const sync = useCallback(() => {
    const element = scroller.current;
    if (!element || !ready) return;
    nearBottom.current =
      element.scrollHeight - element.scrollTop - element.clientHeight <
      NEAR_BOTTOM;
    setReading(
      channelId,
      nearBottom.current && document.visibilityState === "visible",
    );
  }, [channelId, ready, setReading]);

  // Coming on screen (Next.js keeps a channel you've left mounted, hidden).
  useEffect(() => {
    enterChannel(channelId);
    return () => setReading(channelId, false);
  }, [channelId, enterChannel, setReading]);

  useEffect(() => {
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [sync]);

  // Older messages arrived above: stay at the bottom if that's where the
  // reader is, or else move down by as much as was added, so what was on
  // screen stays exactly where it was.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (nearBottom.current) element.scrollTop = element.scrollHeight;
    else element.scrollTop += element.scrollHeight - lastHeight.current;
    // Near the top with more to load (always true of a channel shorter
    // than the screen): fetch the page before.
    if (element.scrollTop < NEAR_TOP) void loadOlder(channelId);
  }, [oldest, channelId, loadOlder]);

  // Land on the newest message, and stay there as more arrive, unless the
  // reader has scrolled up: then nothing moves under them.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && nearBottom.current) element.scrollTop = element.scrollHeight;
  }, [newest]);

  useLayoutEffect(() => {
    nearBottom.current = true;
  }, [channelId]);

  // Anything that makes the list taller without adding a message (a first
  // reaction under the newest one) keeps the newest in view too.
  useEffect(() => {
    if (!content.current) return;
    const observer = new ResizeObserver(() => {
      const element = scroller.current;
      if (element && nearBottom.current)
        element.scrollTop = element.scrollHeight;
    });
    observer.observe(content.current);
    return () => observer.disconnect();
  }, []);

  // Each time the channel comes on screen: land on the newest message,
  // unless that would skip past unread ones. Then start at the "new" line.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element || !ready || !entry) return;
    const line = element.querySelector<HTMLElement>("[data-new-line]");
    element.scrollTop = line
      ? element.scrollTop +
        line.getBoundingClientRect().top -
        element.getBoundingClientRect().top -
        NEW_LINE_GAP
      : element.scrollHeight;
    sync();
  }, [entry, ready, sync]);

  useLayoutEffect(() => {
    if (scroller.current) lastHeight.current = scroller.current.scrollHeight;
  });

  function jumpToLatest() {
    const element = scroller.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    // The button goes once you're there: don't leave focus nowhere.
    document.getElementById(composerId(channelId))?.focus();
  }

  return (
    <>
      <div
        ref={scroller}
        onScroll={(event) => {
          sync();
          if (event.currentTarget.scrollTop < NEAR_TOP)
            void loadOlder(channelId);
        }}
        // The browser's own scroll anchoring is off: the place is held above,
        // the same way in every browser.
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4 [overflow-anchor:none] tablet:px-6 desktop:px-8"
      >
        <div
          ref={content}
          className="mx-auto flex min-h-full max-w-log flex-col justify-end"
        >
          {!messages || !history ? (
            <p className="py-6 text-center text-sm text-ink-3">
              Loading messages…
            </p>
          ) : (
            <>
              {/* Always the same height, so it never moves the messages. */}
              <p className="flex h-10 shrink-0 items-center justify-center text-sm text-ink-3">
                {history === "loading"
                  ? "Loading earlier messages…"
                  : history === "done"
                    ? `This is the start of ${label}.`
                    : null}
              </p>
              <ol aria-label={`Messages in ${label}`} {...keys.props}>
                {messages.map((message, index) => (
                  <MessageRow
                    key={message.clientId}
                    message={message}
                    previous={messages[index - 1]}
                    firstNew={message.id === firstNew}
                    tabStop={message.clientId === keys.tabStop}
                    thread={summaries.get(message.id)}
                    threadHref={threadHref(message.id)}
                    canReact={Boolean(canReact)}
                    acting={acting?.clientId === message.clientId}
                    onAct={(view) =>
                      setActing({ clientId: message.clientId, view })
                    }
                  />
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
      <MessageSheet
        message={
          (acting &&
            messages?.find(
              (m) => m.clientId === acting.clientId && !m.status,
            )) ||
          null
        }
        view={acting?.view ?? "actions"}
        canReact={Boolean(canReact)}
        onReply={(message) => router.push(threadHref(message.id))}
        onView={(view) => setActing((now) => now && { ...now, view })}
        onClose={() => setActing(null)}
      />
      {ready && !reading && (
        <button
          type="button"
          onClick={jumpToLatest}
          className={`absolute bottom-3 left-1/2 z-10 flex h-11 -translate-x-1/2 items-center gap-1.5 rounded-full px-3.5 text-sm-strong whitespace-nowrap shadow-md outline-offset-2 outline-club-ink focus-visible:outline-2 tablet:h-[2.125rem] ${
            unread > 0
              ? "bg-accent text-on-accent"
              : "bg-club text-on-club dark:border dark:border-club-ink"
          }`}
        >
          <ArrowDown size={16} strokeWidth={1.75} aria-hidden="true" />
          {unread > 0
            ? `${unread} new ${unread === 1 ? "message" : "messages"}`
            : "Jump to latest"}
        </button>
      )}
    </>
  );
}

export function MessageRow({
  message,
  previous,
  firstNew,
  tabStop,
  thread,
  threadHref,
  plain = false,
  canReact,
  acting,
  onAct,
}: {
  message: Message;
  previous?: Message;
  // Whether the "new" line goes above this message.
  firstNew: boolean;
  // Whether this is the message Tab lands on. Only its own buttons and
  // links can be tabbed to; the rest wait for the arrow keys to reach them.
  tabStop: boolean;
  // The message's thread, if it has replies, and where it opens. Left out
  // inside a thread, where there's nowhere further to go.
  thread?: ThreadSummary;
  threadHref?: string;
  // Never under the day it was sent: a thread reads as one conversation.
  plain?: boolean;
  canReact: boolean;
  // Whether this message's actions or picker are open.
  acting: boolean;
  // Opens this message's actions, or the emoji picker for it.
  onAct(view: Acting["view"]): void;
}) {
  const router = useRouter();
  const hold = useHold(() => onAct("actions"));
  const author = useChat((state) => state.profiles[message.authorId]);
  const retryMessage = useChat((state) => state.retryMessage);
  const deleteFailedMessage = useChat((state) => state.deleteFailedMessage);
  const name = author?.displayName ?? "Former member";
  const sent = new Date(message.createdAt);
  const before = previous && new Date(previous.createdAt);

  const newDay = !before || dayKey(before) !== dayKey(sent);
  // Grouped under one name: same person, same day, within five minutes.
  const grouped =
    !newDay &&
    !firstNew &&
    previous.authorId === message.authorId &&
    sent.getTime() - before.getTime() < GROUP_WINDOW;

  const time = (
    <time
      dateTime={message.createdAt}
      className="font-display text-display-xs text-ink-3 uppercase"
    >
      {clock.format(sent)}
    </time>
  );
  const failed = message.status === "failed";
  // Only a message that's been sent can be reacted to or acted on.
  const confirmed = !message.status;

  return (
    <>
      {newDay && !plain && <DaySeparator date={sent} />}
      {firstNew && (
        <li data-new-line className="flex items-center gap-2 pt-3 pb-1">
          <span aria-hidden="true" className="h-0.5 flex-1 bg-accent" />
          <span className="relative rounded-xs bg-accent px-1.5 py-0.5 font-display text-display-2xs text-on-accent uppercase">
            New<span className="sr-only"> messages</span>
          </span>
        </li>
      )}
      <li
        data-message={message.clientId}
        data-id={message.id}
        data-sent={confirmed ? "" : undefined}
        tabIndex={tabStop ? 0 : -1}
        {...(confirmed ? hold : null)}
        className={`group relative -mx-3 flex gap-3 rounded-md px-3 py-1.5 -outline-offset-2 [-webkit-touch-callout:none] pointer-coarse:select-none outline-club-ink transition-colors duration-(--motion) ease-out focus-visible:outline-2 ${
          failed ? "bg-danger-tint" : "hover:bg-card"
        } ${grouped ? "" : "mt-2"} data-found:bg-card data-found:shadow-[inset_3px_0_0_var(--club-ink)]`}
      >
        <div className="flex w-8 shrink-0 justify-center tablet:w-10">
          {grouped ? (
            <span className="pt-1 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
              {time}
            </span>
          ) : (
            <Avatar
              seed={author?.avatarSeed ?? message.authorId}
              url={author?.avatarUrl}
              className="h-8 w-8 tablet:h-10 tablet:w-10"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          {grouped ? (
            // Hidden from view, but still read out with the message.
            <span className="sr-only">
              {name}, {clock.format(sent)}:
            </span>
          ) : (
            <p className="flex items-baseline gap-2">
              <span className="text-base-strong text-ink">{name}</span>
              {time}
            </p>
          )}
          {/* A photo can be the whole message. */}
          {(message.body || message.status === "sending") && (
            <p
              className={`text-base wrap-anywhere whitespace-pre-wrap ${
                message.status === "sending" ? "text-ink-3" : "text-ink"
              }`}
            >
              <MessageBody body={message.body} tabbable={tabStop} />
              {message.status === "sending" && (
                <span className="text-xs"> Sending…</span>
              )}
            </p>
          )}
          {message.photo && (
            <MessagePhoto
              photo={message.photo}
              fallbackAlt={`Photo from ${name}`}
              tabbable={tabStop}
            />
          )}
          {message.linkPreview && (
            <LinkPreviewCard preview={message.linkPreview} tabbable={tabStop} />
          )}
          {confirmed && (
            <Reactions
              message={message}
              canReact={canReact}
              tabbable={tabStop}
              onPicker={() => onAct("picker")}
            />
          )}
          {thread && threadHref && (
            <ThreadLink
              message={message}
              thread={thread}
              href={threadHref}
              tabbable={tabStop}
            />
          )}
          {failed && (
            // An alert, so a screen reader hears that it didn't go.
            <p
              role="alert"
              className="mt-1 flex flex-wrap items-center gap-x-3 text-sm-strong text-danger"
            >
              <span className="flex items-center gap-1.5">
                <CircleAlert size={16} strokeWidth={1.75} aria-hidden="true" />
                Not sent.
              </span>
              {(
                [
                  ["Try again", retryMessage],
                  ["Delete", deleteFailedMessage],
                ] as const
              ).map(([label, act]) => (
                <button
                  key={label}
                  type="button"
                  tabIndex={tabStop ? 0 : -1}
                  onClick={() => {
                    act(message.channelId, message.clientId);
                    // The button is about to go: don't leave focus nowhere.
                    document
                      .getElementById(composerId(message.channelId))
                      ?.focus();
                  }}
                  className="-my-2 rounded-xs py-2 text-ink underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2"
                >
                  {label}
                  <span className="sr-only">: {message.body}</span>
                </button>
              ))}
            </p>
          )}
        </div>
        {confirmed && (
          <ActionBar
            message={message}
            canReact={canReact}
            tabbable={tabStop}
            held={acting}
            onPicker={() => onAct("picker")}
            onReply={threadHref ? () => router.push(threadHref) : undefined}
          />
        )}
      </li>
    </>
  );
}

// The reply summary under a message with a thread: a few faces, how many
// replies, and when the last one came. It's the way into the thread, and
// it's where the people in the thread see that there's something new.
function ThreadLink({
  message,
  thread,
  href,
  tabbable,
}: {
  message: Message;
  thread: ThreadSummary;
  href: string;
  tabbable: boolean;
}) {
  const profiles = useChat((state) => state.profiles);
  const last = new Date(thread.lastReplyAt);
  const when =
    relativeDay(last) === "Today"
      ? clock.format(last)
      : (relativeDay(last) ?? dayLabel.format(last));
  const replies = `${thread.count} ${thread.count === 1 ? "reply" : "replies"}`;

  return (
    <Link
      href={href}
      data-thread-summary={message.id}
      tabIndex={tabbable ? 0 : -1}
      className="group/thread mt-1 -ml-1.5 flex min-h-9 w-fit max-w-full flex-wrap items-center gap-x-2 rounded-md px-1.5 outline-offset-1 outline-club-ink focus-visible:outline-2"
    >
      <span aria-hidden="true" className="flex gap-0.5">
        {thread.replierIds.map((id) => (
          <Avatar
            key={id}
            seed={profiles[id]?.avatarSeed ?? id}
            url={profiles[id]?.avatarUrl}
            className="h-5 w-5 rounded-xs"
          />
        ))}
      </span>
      <span
        className={`text-sm text-club-ink underline-offset-2 group-hover/thread:underline ${
          thread.unread > 0 ? "font-bold" : "font-semibold"
        }`}
      >
        {replies}
      </span>
      {thread.unread > 0 && (
        <span className="relative rounded-xs bg-accent px-1.5 py-0.5 font-display text-display-2xs text-on-accent uppercase">
          {thread.unread} new
        </span>
      )}
      <span className="text-xs text-ink-3">
        <span className="sr-only">, </span>Last reply {when}
        <span className="sr-only">. Open thread</span>
      </span>
    </Link>
  );
}

// A list of messages that's one Tab stop: the message the arrow keys were
// last on, or the newest. Every other message is reached with the arrows.
export function useMessageKeys(
  messages: Message[] | undefined,
  {
    onEscape,
    onEnter,
  }: {
    // Escape from a message: usually on to the composer.
    onEscape(): void;
    // Enter on a sent message: the same actions a press and hold opens.
    onEnter(clientId: string): void;
  },
) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const tabStop = messages?.some((m) => m.clientId === focusedId)
    ? focusedId
    : messages?.at(-1)?.clientId;

  return {
    tabStop,
    props: {
      onFocus(event: FocusEvent<HTMLOListElement>) {
        const id = (event.target as HTMLElement).closest<HTMLElement>(
          "[data-message]",
        )?.dataset.message;
        if (id) setFocusedId(id);
      },
      onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
        // Only from a message itself, not from a button or link inside one.
        const row = event.target as HTMLElement;
        if (!row.matches("[data-message]")) return;
        if (event.key === "Escape") {
          // Dealt with: nothing further out should close on it.
          event.preventDefault();
          onEscape();
          return;
        }
        if (event.key === "Enter" && row.dataset.sent !== undefined) {
          event.preventDefault();
          onEnter(row.dataset.message!);
          return;
        }
        const rows = [
          ...event.currentTarget.querySelectorAll<HTMLElement>(
            "[data-message]",
          ),
        ];
        const index = rows.indexOf(row);
        const next =
          event.key === "ArrowUp"
            ? rows[index - 1]
            : event.key === "ArrowDown"
              ? rows[index + 1]
              : event.key === "Home"
                ? rows[0]
                : event.key === "End"
                  ? rows.at(-1)
                  : undefined;
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key))
          return;
        // Stops the keys from scrolling the list as well as moving.
        event.preventDefault();
        next?.focus();
      },
    },
  };
}

// Press and hold, for touch screens, which have no hover. Scrolling,
// drifting or lifting early cancels it, and so does starting on a link or
// a button, which have their own job.
function useHold(onHold: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const cancel = () => clearTimeout(timer.current);

  useEffect(() => cancel, []);

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      held.current = false;
      if (
        event.pointerType === "mouse" ||
        (event.target as HTMLElement).closest("a, button")
      )
        return;
      start.current = { x: event.clientX, y: event.clientY };
      cancel();
      timer.current = setTimeout(() => {
        held.current = true;
        onHold();
      }, HOLD);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (
        Math.hypot(
          event.clientX - start.current.x,
          event.clientY - start.current.y,
        ) > HOLD_DRIFT
      )
        cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    // The browser's own long-press menu would open over the sheet.
    onContextMenu(event: { preventDefault(): void }) {
      if (held.current) event.preventDefault();
    },
  };
}

function DaySeparator({ date }: { date: Date }) {
  const relative = relativeDay(date);
  return (
    <li className="flex items-center gap-3 pt-5 pb-2">
      <span aria-hidden="true" className="h-px flex-1 bg-rule" />
      <span className="font-display text-display-xs text-ink-3 uppercase">
        {relative && `${relative} · `}
        {dayLabel.format(date)}
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-rule" />
    </li>
  );
}
