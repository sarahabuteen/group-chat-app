"use client";

import { Hash, ImagePlus, Lock, SendHorizontal, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  PHOTO_ALT_MAX,
  PHOTO_LIMIT,
  PHOTO_TYPES,
  PhotoError,
  preparePhoto,
} from "@/lib/chat/photo";
import type { PhotoRef } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useChat } from "./chat-provider";
import { composerId } from "./message-list";
import { rememberPhotoUrl } from "./photo";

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

// The photo waiting to go with the next message. It uploads as soon as
// it's attached, so by the time the words are written it's usually there.
type Attached = {
  // Tells this attachment's upload from one that was removed.
  key: string;
  blob: Blob;
  // Shown from the browser's own memory, before and after it's sent.
  preview: string;
  width: number;
  height: number;
  alt: string;
  // 0 to 1.
  progress: number;
  state: "uploading" | "ready" | "failed";
  stored?: PhotoRef;
};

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
  const uploadPhoto = useChat((state) => state.uploadPhoto);
  const removePhoto = useChat((state) => state.removePhoto);
  const [photo, setPhoto] = useState<Attached | null>(null);
  const [photoError, setPhotoError] = useState<string>();
  const upload = useRef<AbortController | null>(null);
  const picker = useRef<HTMLInputElement>(null);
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
  // A photo is enough to send; a photo that isn't up yet holds the send.
  const empty = text.trim().length === 0 && photo?.state !== "ready";
  const waiting = photo !== null && photo.state !== "ready";
  const blocked = empty || waiting;

  // Leaving with an upload still going stops it.
  useEffect(() => () => upload.current?.abort(), []);

  function start(attached: Attached) {
    upload.current?.abort();
    const controller = new AbortController();
    upload.current = controller;
    const mine = (now: Attached | null) => now?.key === attached.key;
    uploadPhoto(
      channelId,
      attached.blob,
      (progress) =>
        setPhoto((now) => (mine(now) ? { ...now!, progress } : now)),
      controller.signal,
    ).then(
      (stored) => {
        // Removed while it was on its way: take it back.
        if (controller.signal.aborted) return void removePhoto(stored);
        if (stored.path) rememberPhotoUrl(stored.path, attached.preview);
        setPhoto((now) =>
          mine(now) ? { ...now!, stored, progress: 1, state: "ready" } : now,
        );
      },
      () => {
        if (controller.signal.aborted) return;
        setPhoto((now) => (mine(now) ? { ...now!, state: "failed" } : now));
      },
    );
  }

  async function attach(file: Blob) {
    setPhotoError(undefined);
    detach();
    try {
      const prepared = await preparePhoto(file);
      const attached: Attached = {
        ...prepared,
        key: crypto.randomUUID(),
        preview: URL.createObjectURL(prepared.blob),
        alt: "",
        progress: 0,
        state: "uploading",
      };
      setPhoto(attached);
      start(attached);
    } catch (error) {
      setPhotoError(
        error instanceof PhotoError
          ? error.message
          : "That photo couldn't be added. Try again.",
      );
    }
  }

  // Takes the photo off again, wherever its upload has got to.
  function detach() {
    upload.current?.abort();
    upload.current = null;
    setPhoto((now) => {
      if (now?.stored) void removePhoto(now.stored);
      if (now) URL.revokeObjectURL(now.preview);
      return null;
    });
  }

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
    if (blocked) return;
    void sendMessage(
      channelId,
      toBody(text.trim()),
      parentId,
      photo?.stored
        ? {
            ...photo.stored,
            // Until the confirmed message arrives, it shows from here.
            url: photo.stored.url ?? photo.preview,
            width: photo.width,
            height: photo.height,
            alt: photo.alt.trim(),
          }
        : null,
    );
    // Not revoked: the message it's now part of is showing it.
    upload.current = null;
    setPhoto(null);
    setPhotoError(undefined);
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
      <p role="alert" className="text-sm text-danger empty:hidden">
        {photoError}
      </p>
      {/* The border's color is the focus state. Forced colors (Windows High
          Contrast) replace border colors, so there's also an outline that
          only shows there: transparent is painted in a system color. */}
      <div className="rounded-lg border border-rule-control bg-ground p-1.5 outline-offset-1 outline-transparent transition-colors duration-(--motion) ease-out focus-within:border-club-ink focus-within:outline-2">
        {photo && (
          <div className="mb-1.5 flex gap-3 border-b border-rule p-1.5 pb-3">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- a preview from the browser's own memory */}
              <img
                src={photo.preview}
                alt=""
                className={`h-full w-full object-cover ${photo.state === "ready" ? "" : "opacity-50"}`}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <label className="sr-only" htmlFor={`${listId}-alt`}>
                Describe this photo for people who can&apos;t see it (optional)
              </label>
              <input
                id={`${listId}-alt`}
                type="text"
                value={photo.alt}
                maxLength={PHOTO_ALT_MAX}
                placeholder="Describe this photo (optional)"
                onChange={(event) =>
                  setPhoto((now) => now && { ...now, alt: event.target.value })
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    send();
                  }
                }}
                className="h-9 w-full min-w-0 rounded-sm border border-rule-control bg-ground px-2.5 text-sm text-ink outline-offset-2 outline-club-ink placeholder:text-ink-3 focus-visible:border-club-ink focus-visible:outline-2"
              />
              {photo.state === "uploading" && (
                <div className="flex items-center gap-2 text-xs text-ink-2">
                  <div
                    role="progressbar"
                    aria-label="Uploading photo"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(photo.progress * 100)}
                    className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-card"
                  >
                    <div
                      style={{ width: `${Math.round(photo.progress * 100)}%` }}
                      className="h-full rounded-full bg-club-ink transition-[width] duration-(--motion) ease-out"
                    />
                  </div>
                  <span aria-hidden="true" className="w-9 shrink-0 text-right">
                    {Math.round(photo.progress * 100)}%
                  </span>
                </div>
              )}
              {photo.state === "failed" && (
                <p role="alert" className="text-xs text-danger">
                  The upload didn&apos;t finish.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      const again: Attached = {
                        ...photo,
                        progress: 0,
                        state: "uploading",
                      };
                      setPhoto(again);
                      start(again);
                    }}
                    className="font-semibold underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2"
                  >
                    Try again
                  </button>
                </p>
              )}
              {photo.state === "ready" && (
                <p className="text-xs text-ink-3">Ready to send.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                detach();
                field.current?.focus();
              }}
              aria-label="Remove photo"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-ink-2 outline-offset-2 outline-club-ink hover:bg-card hover:text-ink focus-visible:outline-2 tablet:h-9 tablet:w-9"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            ref={picker}
            type="file"
            accept={PHOTO_TYPES.join(",")}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              // The same photo can be picked again after removing it.
              event.target.value = "";
              if (file) void attach(file);
            }}
          />
          <button
            type="button"
            onClick={() => picker.current?.click()}
            aria-label={`Attach a photo, up to ${PHOTO_LIMIT}`}
            title={`Attach a photo (up to ${PHOTO_LIMIT})`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm text-ink-2 outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out hover:bg-card hover:text-ink focus-visible:outline-2 tablet:h-9 tablet:w-9"
          >
            <ImagePlus size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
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
            // A photo copied from somewhere else, pasted straight in.
            onPaste={(event) => {
              const file = [...event.clipboardData.files].find((f) =>
                f.type.startsWith("image/"),
              );
              if (!file) return;
              event.preventDefault();
              void attach(file);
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
            aria-disabled={blocked}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-club text-on-club outline-offset-2 outline-club-ink dark:border dark:border-club-ink transition-colors duration-(--motion) ease-out hover:bg-club-active focus-visible:outline-2 aria-disabled:opacity-50 tablet:h-9 tablet:w-9"
          >
            <SendHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
      {/* Said once when the photo is up, so nobody has to watch the bar. */}
      <p role="status" className="sr-only">
        {photo?.state === "ready" && "Photo uploaded. Ready to send."}
      </p>
    </form>
  );
}
