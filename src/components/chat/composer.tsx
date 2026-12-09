"use client";

import { Hash, Lock, SendHorizontal } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { useChat } from "./chat-provider";
import { composerId } from "./message-list";

const MAX_LENGTH = 4000;
const MAX_SUGGESTIONS = 6;

// What's being typed at the caret: "@fra" or "#rou", from where it starts.
type Trigger = { kind: "@" | "#"; start: number; query: string };

// Something that can be mentioned: how it reads in the field, and the token
// it's stored as (data/README.md, Conventions).
type Suggestion = {
  id: string;
  label: string;
  token: string;
  avatarSeed?: string;
  avatarUrl?: string | null;
  isPrivate?: boolean;
};

// An @ or # at the start of a word, and what follows it up to the caret. A
// name can have one space in it ("@Fran Wh"); a channel name has none.
function findTrigger(text: string, caret: number): Trigger | null {
  const match = /(?:^|\s)([@#])([^\s@#]*(?: [^\s@#]*)?)$/.exec(
    text.slice(0, caret),
  );
  if (!match) return null;
  const [, kind, query] = match;
  if (kind === "#" && query.includes(" ")) return null;
  return {
    kind: kind as Trigger["kind"],
    start: caret - query.length - 1,
    query,
  };
}

// Matches the start of the name, or of any word in it.
const matches = (name: string, query: string) => {
  const q = query.toLowerCase();
  const n = name.toLowerCase();
  return (
    n.startsWith(q) || n.split(/[\s-]+/).some((word) => word.startsWith(q))
  );
};

export function Composer({
  channelId,
  parentId = null,
  to,
}: {
  channelId: string;
  // The message whose thread this replies in, if it's a thread's composer.
  parentId?: string | null;
  // Who the message goes to: "#routes", or a person's name.
  to: string;
}) {
  const sendMessage = useChat((state) => state.sendMessage);
  const setTyping = useChat((state) => state.setTyping);
  const myId = useChat((state) => state.me?.id);
  const profiles = useChat((state) => state.profiles);
  const channels = useChat((state) => state.channels);
  const clubs = useChat((state) => state.clubs);
  const [text, setText] = useState("");
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [active, setActive] = useState(0);
  // Where Escape closed the suggestions, so they stay closed for that word.
  const [dismissed, setDismissed] = useState<number | null>(null);
  // The people picked from the suggestions, to turn into tokens on sending.
  const picked = useRef<Suggestion[]>([]);
  const field = useRef<HTMLTextAreaElement>(null);
  const listId = useId();
  const empty = text.trim().length === 0;

  const channel = channels.find((c) => c.id === channelId);
  const clubId = channel?.clubId;
  // Every channel here that this person can see, private ones included:
  // anyone who can't see one gets a locked "private channel" in its place.
  const clubChannels = channels.filter((c) => c.clubId === clubId && !c.isDm);
  // In a private channel only its own members are offered, so a mention
  // can't reach someone who isn't allowed to read it.
  const mentionable = channel?.isPrivate
    ? channel.memberIds
    : (clubs.find((c) => c.id === clubId)?.memberIds ?? []);

  const suggestions: Suggestion[] = !trigger
    ? []
    : trigger.kind === "@"
      ? mentionable
          .map((id) => profiles[id])
          .filter(
            (p) =>
              p !== undefined &&
              p.id !== myId &&
              matches(p.displayName, trigger.query),
          )
          .sort((a, b) => a.displayName.localeCompare(b.displayName))
          .slice(0, MAX_SUGGESTIONS)
          .map((p) => ({
            id: p.id,
            label: `@${p.displayName}`,
            token: `<@${p.id}>`,
            avatarSeed: p.avatarSeed,
            avatarUrl: p.avatarUrl,
          }))
      : clubChannels
          .filter((c) => matches(c.name, trigger.query))
          .slice(0, MAX_SUGGESTIONS)
          .map((c) => ({
            id: c.id,
            label: `#${c.name}`,
            token: `<#${c.id}>`,
            isPrivate: c.isPrivate,
          }));

  const open = suggestions.length > 0 && trigger?.start !== dismissed;
  const current = Math.min(active, suggestions.length - 1);

  function track(element: HTMLTextAreaElement) {
    const next = findTrigger(element.value, element.selectionStart);
    if (next?.start !== trigger?.start || next?.query !== trigger?.query) {
      setTrigger(next);
      setActive(0);
    }
    if (next?.start !== dismissed) setDismissed(null);
  }

  // Puts the name in the field as plain text. It becomes a token when the
  // message is sent, if it's still there as written.
  function pick(suggestion: Suggestion) {
    const element = field.current;
    if (!element || !trigger) return;
    const before = text.slice(0, trigger.start);
    const after = text.slice(element.selectionStart).replace(/^ /, "");
    const next = `${before}${suggestion.label} ${after}`;
    if (trigger.kind === "@") picked.current.push(suggestion);
    setText(next);
    setTrigger(null);
    element.focus();
    const caret = before.length + suggestion.label.length + 1;
    requestAnimationFrame(() => element.setSelectionRange(caret, caret));
  }

  // The text as it's stored: picked names and channel names as tokens.
  function toBody(value: string) {
    let body = value;
    const people = [...picked.current].sort(
      (a, b) => b.label.length - a.label.length,
    );
    for (const person of people)
      body = body.split(person.label).join(person.token);
    // A channel needs no picking: "#routes" is its whole name.
    return body.replace(/(^|\s)#([^\s#<>]+)/g, (whole, space, name) => {
      const channel = clubChannels.find((c) => c.name === name);
      return channel ? `${space}<#${channel.id}>` : whole;
    });
  }

  // Sending never blocks the composer: the message shows up at once, and
  // the field is ready for the next one.
  function send() {
    if (empty) return;
    void sendMessage(channelId, toBody(text.trim()), parentId);
    picked.current = [];
    setText("");
    setTrigger(null);
    field.current?.focus();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className={`relative px-4 pb-4 ${
        parentId ? "tablet:px-5" : "tablet:px-6 desktop:px-8"
      }`}
    >
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={trigger?.kind === "@" ? "People" : "Channels"}
          className="absolute inset-x-4 bottom-full z-20 mb-1 max-w-80 rounded-lg bg-ground p-1 shadow-lg ring-1 ring-rule tablet:inset-x-6 desktop:inset-x-8"
        >
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === current}
              // Keeps the focus in the field while choosing with a pointer.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(suggestion)}
              onMouseEnter={() => setActive(index)}
              className={`flex h-11 cursor-pointer items-center gap-2 rounded-sm px-2 text-sm text-ink tablet:h-9 ${
                index === current ? "bg-card font-semibold" : ""
              }`}
            >
              {suggestion.avatarSeed ? (
                <Avatar
                  seed={suggestion.avatarSeed}
                  url={suggestion.avatarUrl}
                  className="h-5 w-5 shrink-0 rounded-xs"
                />
              ) : suggestion.isPrivate ? (
                <>
                  <Lock
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0 text-ink-2"
                  />
                  <span className="sr-only">private</span>
                </>
              ) : (
                <Hash
                  size={16}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="shrink-0 text-ink-2"
                />
              )}
              <span className="truncate">{suggestion.label.slice(1)}</span>
            </li>
          ))}
        </ul>
      )}
      {/* Tells a screen reader the suggestions are there, and how many. */}
      <p role="status" className="sr-only">
        {open &&
          `${suggestions.length} ${
            suggestions.length === 1 ? "suggestion" : "suggestions"
          }. Up and down arrows to choose, Enter to pick, Escape to close.`}
      </p>
      <div className="flex items-end gap-2 rounded-lg border border-rule-control bg-ground p-1.5 transition-colors duration-(--motion) ease-out focus-within:border-club-ink">
        <textarea
          ref={field}
          id={composerId(parentId ?? channelId)}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            track(event.target);
            setTyping(
              channelId,
              event.target.value.trim().length > 0,
              parentId,
            );
          }}
          // The caret moved without typing: an arrow key, or a click.
          onSelect={(event) => track(event.currentTarget)}
          onBlur={() => {
            setTyping(channelId, false, parentId);
            setTrigger(null);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;

            if (open) {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                setActive(
                  (current + step + suggestions.length) % suggestions.length,
                );
                return;
              }
              if (event.key === "Enter" || event.key === "Tab") {
                event.preventDefault();
                pick(suggestions[current]);
                return;
              }
              if (event.key === "Escape") {
                event.preventDefault();
                setDismissed(trigger?.start ?? null);
                return;
              }
            }

            // Enter sends, Shift+Enter adds a line. Not while an input
            // method is still composing a character.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          rows={1}
          maxLength={MAX_LENGTH}
          aria-label={parentId ? `Reply to ${to}` : `Message ${to}`}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? `${listId}-${current}` : undefined}
          placeholder={parentId ? "Reply in thread" : `Message ${to}`}
          // Grows with its content up to a limit, then scrolls.
          className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2.5 py-2.5 text-base text-ink outline-none placeholder:text-ink-3 tablet:min-h-9 tablet:py-1.5"
        />
        <button
          type="submit"
          aria-label="Send message"
          aria-disabled={empty}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-club text-on-club outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out hover:bg-club-active focus-visible:outline-2 aria-disabled:opacity-50 tablet:h-9 tablet:w-9"
        >
          <SendHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
