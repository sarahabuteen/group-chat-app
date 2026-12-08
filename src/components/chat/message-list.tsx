"use client";

import { CircleAlert } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import type { Message } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useChat } from "./chat-provider";
import { MessageBody } from "./message-body";

const GROUP_WINDOW = 5 * 60 * 1000;
// How close to the bottom still counts as reading the newest messages.
const NEAR_BOTTOM = 120;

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
  channelName,
}: {
  channelId: string;
  channelName: string;
}) {
  const all = useChat((state) => state.messages[channelId]);
  const scroller = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);

  // Thread replies stay out of the channel until threads are built (stage 4).
  const messages = all?.filter((m) => !m.parentId);
  const newest = messages?.at(-1)?.id;

  // Land on the newest message, and stay there as more arrive, unless the
  // reader has scrolled up: then nothing moves under them.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && nearBottom.current) element.scrollTop = element.scrollHeight;
  }, [newest]);

  useLayoutEffect(() => {
    nearBottom.current = true;
  }, [channelId]);

  return (
    <div
      ref={scroller}
      onScroll={(event) => {
        const el = event.currentTarget;
        nearBottom.current =
          el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM;
      }}
      className="min-h-0 flex-1 overflow-y-auto px-4 py-4 tablet:px-6 desktop:px-8"
    >
      <div className="mx-auto flex min-h-full max-w-log flex-col justify-end">
        {!messages ? (
          <p className="py-6 text-center text-sm text-ink-3">
            Loading messages…
          </p>
        ) : messages.length === 0 ? (
          <p className="py-6 text-center text-base text-ink-2">
            This is the start of #{channelName}.
          </p>
        ) : (
          <ol aria-label={`Messages in #${channelName}`}>
            {messages.map((message, index) => (
              <MessageRow
                key={message.clientId}
                message={message}
                previous={messages[index - 1]}
              />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function MessageRow({
  message,
  previous,
}: {
  message: Message;
  previous?: Message;
}) {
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

  return (
    <>
      {newDay && <DaySeparator date={sent} />}
      <li
        className={`group -mx-3 flex gap-3 rounded-md px-3 py-1.5 transition-colors duration-(--motion) ease-out ${
          failed ? "bg-danger-tint" : "hover:bg-card"
        } ${grouped ? "" : "mt-2"}`}
      >
        <div className="flex w-8 shrink-0 justify-center tablet:w-10">
          {grouped ? (
            <span className="pt-1 opacity-0 group-hover:opacity-100">
              {time}
            </span>
          ) : (
            <Avatar
              seed={author?.avatarSeed ?? message.authorId}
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
          <p
            className={`text-base wrap-anywhere whitespace-pre-wrap ${
              message.status === "sending" ? "text-ink-3" : "text-ink"
            }`}
          >
            <MessageBody body={message.body} />
            {message.status === "sending" && (
              <span className="text-xs"> Sending…</span>
            )}
          </p>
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
      </li>
    </>
  );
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
