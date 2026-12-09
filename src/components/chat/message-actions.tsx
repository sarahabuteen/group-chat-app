"use client";

import { Check, Copy, MessageSquareReply, SmilePlus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { QUICK_EMOJI, emojiName } from "@/lib/chat/emoji";
import type { Message, Profile, Reaction } from "@/lib/chat/types";
import { useChat } from "./chat-provider";
import { EmojiPicker } from "./emoji-picker";
import { plainBody } from "./message-body";
import { Sheet } from "./sheet";

// Which message's actions are open, and which of the two views.
export type Acting = { clientId: string; view: "actions" | "picker" };

// "Fran Whitlock, Dele Adeyemi and you".
function namesOf(
  reaction: Reaction,
  profiles: Record<string, Profile>,
  myId: string | undefined,
) {
  const names = reaction.profileIds
    .filter((id) => id !== myId)
    .map((id) => profiles[id]?.displayName ?? "A former member");
  if (reaction.profileIds.includes(myId ?? ""))
    names.push(names.length ? "you" : "You");
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

const countOf = (reaction: Reaction) => {
  const count = reaction.profileIds.length;
  return `${count} ${emojiName(reaction.emoji)} ${count === 1 ? "reaction" : "reactions"}`;
};

function useCopy(message: Message) {
  const profiles = useChat((state) => state.profiles);
  const channels = useChat((state) => state.channels);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return {
    copied,
    async copy() {
      try {
        await navigator.clipboard.writeText(
          plainBody(message.body, profiles, channels),
        );
        setCopied(true);
      } catch {
        // The browser said no: nothing was copied, so say nothing.
      }
    },
  };
}

// The reactions under a message: one pill per emoji, with its count. Yours
// are marked by more than their border, and each says who's behind it.
export function Reactions({
  message,
  // Whether this person can react here, and Tab can reach the pills.
  canReact,
  tabbable,
  onPicker,
}: {
  message: Message;
  canReact: boolean;
  tabbable: boolean;
  onPicker(): void;
}) {
  const profiles = useChat((state) => state.profiles);
  const myId = useChat((state) => state.me?.id);
  const toggleReaction = useChat((state) => state.toggleReaction);
  const id = useId();

  if (message.reactions.length === 0) return null;

  return (
    <ul aria-label="Reactions" className="mt-1 flex flex-wrap gap-1">
      {message.reactions.map((reaction, index) => {
        const mine = reaction.profileIds.includes(myId ?? "");
        return (
          <li key={reaction.emoji} className="group/pill relative">
            <button
              type="button"
              tabIndex={tabbable ? 0 : -1}
              aria-pressed={mine}
              aria-disabled={!canReact}
              aria-label={countOf(reaction)}
              aria-describedby={`${id}-${index}`}
              onClick={() => {
                if (canReact)
                  toggleReaction(
                    message.channelId,
                    message.id,
                    reaction.emoji,
                  ).catch(() => {});
              }}
              className={`flex h-8 items-center gap-1 rounded-full border px-2 outline-offset-1 outline-club-ink transition-colors duration-(--motion) ease-out focus-visible:outline-2 tablet:h-7 ${
                mine
                  ? "border-club-ink bg-card"
                  : "border-rule-strong bg-ground"
              } ${canReact ? "hover:border-club-ink" : "cursor-default"}`}
            >
              <span aria-hidden="true" className="text-base leading-none">
                {reaction.emoji}
              </span>
              {/* Wide enough that a count going from 9 to 10 is the only
                  thing that moves. */}
              <span className="min-w-[1ch] text-center text-xs-strong text-ink">
                {reaction.profileIds.length}
              </span>
            </button>
            <span
              id={`${id}-${index}`}
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-0 z-20 mb-1 hidden w-max max-w-56 rounded-sm bg-shell px-2 py-1 text-xs text-white shadow-sm group-focus-within/pill:block group-hover/pill:block"
            >
              {namesOf(reaction, profiles, myId)}
            </span>
          </li>
        );
      })}
      {canReact && (
        <li>
          <button
            type="button"
            tabIndex={tabbable ? 0 : -1}
            aria-label="Add a reaction"
            onClick={onPicker}
            className="flex h-8 w-9 items-center justify-center rounded-full border border-rule-strong bg-ground text-ink-2 outline-offset-1 outline-club-ink transition-colors duration-(--motion) ease-out hover:border-club-ink hover:text-ink focus-visible:outline-2 tablet:h-7"
          >
            <SmilePlus size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </li>
      )}
    </ul>
  );
}

const barButton =
  "flex h-8 w-8 items-center justify-center rounded-sm text-ink-2 aria-pressed:bg-card -outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out hover:bg-card hover:text-ink focus-visible:outline-2";

// The bar that floats over a message under the pointer or the keyboard's
// focus. Touch screens get the sheet instead (press and hold).
export function ActionBar({
  message,
  canReact,
  tabbable,
  // Stays up while this message's picker or sheet is open, so focus has
  // somewhere to come back to.
  held,
  onPicker,
  onReply,
}: {
  message: Message;
  canReact: boolean;
  tabbable: boolean;
  held: boolean;
  onPicker(): void;
  // Opens the message's thread. Left out inside a thread.
  onReply?: () => void;
}) {
  const myId = useChat((state) => state.me?.id);
  const toggleReaction = useChat((state) => state.toggleReaction);
  const { copied, copy } = useCopy(message);
  const tabIndex = tabbable ? 0 : -1;

  return (
    <div
      role="group"
      aria-label="Message actions"
      className={`absolute -top-4 right-2 z-10 hidden gap-0.5 rounded-md bg-ground p-0.5 shadow-sm ring-1 ring-rule-strong any-pointer-fine:group-focus-within:flex any-pointer-fine:group-hover:flex ${
        held ? "any-pointer-fine:flex" : ""
      }`}
    >
      {canReact && (
        <>
          {QUICK_EMOJI.slice(0, 3).map((emoji) => (
            <button
              key={emoji}
              type="button"
              tabIndex={tabIndex}
              aria-pressed={message.reactions.some(
                (r) => r.emoji === emoji && r.profileIds.includes(myId ?? ""),
              )}
              aria-label={`React with ${emojiName(emoji)}`}
              title={`React with ${emojiName(emoji)}`}
              onClick={() =>
                toggleReaction(message.channelId, message.id, emoji).catch(
                  () => {},
                )
              }
              className={`${barButton} text-lg leading-none`}
            >
              <span aria-hidden="true">{emoji}</span>
            </button>
          ))}
          <button
            type="button"
            tabIndex={tabIndex}
            aria-label="Add a reaction"
            title="Add a reaction"
            onClick={onPicker}
            className={barButton}
          >
            <SmilePlus size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </>
      )}
      {onReply && (
        <button
          type="button"
          tabIndex={tabIndex}
          aria-label="Reply in thread"
          title="Reply in thread"
          onClick={onReply}
          className={barButton}
        >
          <MessageSquareReply size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        tabIndex={tabIndex}
        aria-label="Copy text"
        title="Copy text"
        onClick={copy}
        className={barButton}
      >
        {copied ? (
          <Check size={18} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Copy size={18} strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
      <span role="status" className="sr-only">
        {copied && "Copied."}
      </span>
    </div>
  );
}

// A message's actions as a sheet: what press-and-hold opens on a touch
// screen, and Enter on a message anywhere. Also holds the emoji picker,
// wherever it was opened from.
export function MessageSheet({
  message,
  view,
  canReact,
  onReply,
  onView,
  onClose,
}: {
  // Null while it's closed.
  message: Message | null;
  view: Acting["view"];
  canReact: boolean;
  // Opens a message's thread. Left out inside a thread.
  onReply?: (message: Message) => void;
  onView(view: Acting["view"]): void;
  onClose(): void;
}) {
  return (
    <Sheet
      open={message !== null}
      onClose={onClose}
      view={view}
      title={view === "picker" ? "Add a reaction" : "Message"}
    >
      {message &&
        (view === "picker" ? (
          <Picker message={message} onClose={onClose} />
        ) : (
          <Actions
            message={message}
            canReact={canReact}
            onReply={
              onReply &&
              (() => {
                onClose();
                onReply(message);
              })
            }
            onPicker={() => onView("picker")}
            onClose={onClose}
          />
        ))}
    </Sheet>
  );
}

function Picker({ message, onClose }: { message: Message; onClose(): void }) {
  const myId = useChat((state) => state.me?.id);
  const toggleReaction = useChat((state) => state.toggleReaction);

  return (
    <EmojiPicker
      onPick={(emoji) => {
        // Picking one you've already used keeps it: the picker only adds.
        const mine = message.reactions.some(
          (r) => r.emoji === emoji && r.profileIds.includes(myId ?? ""),
        );
        if (!mine)
          toggleReaction(message.channelId, message.id, emoji).catch(() => {});
        onClose();
      }}
    />
  );
}

function Actions({
  message,
  canReact,
  onReply,
  onPicker,
  onClose,
}: {
  message: Message;
  canReact: boolean;
  onReply?: () => void;
  onPicker(): void;
  onClose(): void;
}) {
  const profiles = useChat((state) => state.profiles);
  const channels = useChat((state) => state.channels);
  const myId = useChat((state) => state.me?.id);
  const toggleReaction = useChat((state) => state.toggleReaction);
  const { copied, copy } = useCopy(message);
  const author = profiles[message.authorId]?.displayName ?? "Former member";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
      <blockquote className="rounded-md bg-card px-3 py-2">
        <p className="text-sm-strong text-ink">{author}</p>
        <p className="line-clamp-3 text-sm wrap-anywhere text-ink-2">
          {plainBody(message.body, profiles, channels)}
        </p>
      </blockquote>

      {canReact && (
        <div
          role="group"
          aria-label="React"
          className="mt-3 flex justify-between gap-1"
        >
          {QUICK_EMOJI.map((emoji) => {
            const mine = message.reactions.some(
              (r) => r.emoji === emoji && r.profileIds.includes(myId ?? ""),
            );
            return (
              <button
                key={emoji}
                type="button"
                aria-pressed={mine}
                aria-label={`React with ${emojiName(emoji)}`}
                onClick={() => {
                  toggleReaction(message.channelId, message.id, emoji).catch(
                    () => {},
                  );
                  onClose();
                }}
                className={`flex h-11 w-11 items-center justify-center rounded-full border text-[1.375rem] leading-none outline-offset-1 outline-club-ink focus-visible:outline-2 ${
                  mine ? "border-club-ink bg-card" : "border-rule-strong"
                }`}
              >
                <span aria-hidden="true">{emoji}</span>
              </button>
            );
          })}
          <button
            type="button"
            aria-label="More emoji"
            onClick={onPicker}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-rule-strong text-ink-2 outline-offset-1 outline-club-ink focus-visible:outline-2"
          >
            <SmilePlus size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}

      {message.reactions.length > 0 && (
        <>
          <h3 className="mt-4 font-display text-display-xs text-ink-3 uppercase">
            Who reacted
          </h3>
          <ul className="mt-1">
            {message.reactions.map((reaction) => (
              <li
                key={reaction.emoji}
                className="flex gap-2 py-1 text-sm text-ink"
              >
                <span aria-hidden="true" className="text-base leading-snug">
                  {reaction.emoji}
                </span>
                <span className="sr-only">{countOf(reaction)}:</span>
                <span className="min-w-0">
                  {namesOf(reaction, profiles, myId)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <ul className="mt-3 border-t border-rule pt-1">
        {onReply && (
          <li>
            <button
              type="button"
              onClick={onReply}
              className="flex h-11 w-full items-center gap-3 rounded-md text-left text-base text-ink -outline-offset-2 outline-club-ink focus-visible:outline-2"
            >
              <MessageSquareReply
                size={20}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Reply in thread
            </button>
          </li>
        )}
        <li>
          <button
            type="button"
            onClick={copy}
            className="flex h-11 w-full items-center gap-3 rounded-md text-left text-base text-ink -outline-offset-2 outline-club-ink focus-visible:outline-2"
          >
            {copied ? (
              <Check size={20} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Copy size={20} strokeWidth={1.75} aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy text"}
          </button>
          <span role="status" className="sr-only">
            {copied && "Copied."}
          </span>
        </li>
      </ul>
    </div>
  );
}
