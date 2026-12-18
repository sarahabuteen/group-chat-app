"use client";

import { Hash, Lock, Search } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { plainBody, searchExcerpt, searchWords } from "@/lib/chat/search";
import type { Message } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useBasePath, useChat } from "./chat-provider";

const OPEN_EVENT = "usuals:search";
// Long enough not to search on every key, short enough to feel live.
const WAIT = 180;

export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});
const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const dayAndYear = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function when(createdAt: string) {
  const sent = new Date(createdAt);
  const now = new Date();
  if (sent.toDateString() === now.toDateString()) return clock.format(sent);
  return sent.getFullYear() === now.getFullYear()
    ? day.format(sent)
    : dayAndYear.format(sent);
}

type Found =
  | { state: "idle" | "searching" | "failed" }
  | { state: "done"; query: string; messages: Message[] };

// Search across the club you're in: a dialog with a field and, under it,
// the newest messages that contain every word. Choosing one opens it where
// it was said.
export function MessageSearch() {
  const { clubId } = useParams<{ clubId?: string }>();
  const basePath = useBasePath();
  const club = useChat((state) => state.clubs.find((c) => c.id === clubId));
  const channels = useChat((state) => state.channels);
  const profiles = useChat((state) => state.profiles);
  const myId = useChat((state) => state.me?.id);
  const search = useChat((state) => state.search);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found>({ state: "idle" });
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const titleId = useId();
  const words = searchWords(query);
  const asked = words.join(" ");

  useEffect(() => {
    const show = () => {
      if (dialog.current?.open) return;
      setOpen(true);
      dialog.current?.showModal();
      // What was last searched for is still there: select it, so typing
      // starts again and Enter carries on.
      dialog.current?.querySelector("input")?.select();
    };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  // Search a moment after the typing stops. An answer to a question that's
  // since changed is dropped.
  useEffect(() => {
    if (!open || !clubId) return;
    let stale = false;
    const timer = setTimeout(
      () => {
        if (!asked) {
          setFound({ state: "idle" });
          return;
        }
        setFound((was) =>
          was.state === "done" ? was : { state: "searching" },
        );
        search(clubId, asked).then(
          (messages) =>
            stale || setFound({ state: "done", query: asked, messages }),
          () => stale || setFound({ state: "failed" }),
        );
      },
      asked ? WAIT : 0,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [open, clubId, asked, search]);

  const results = found.state === "done" ? found.messages : [];

  // Down from the field into the results, and up and down through them.
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [...(list.current?.querySelectorAll("a") ?? [])];
    if (links.length === 0) return;
    event.preventDefault();
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "ArrowUp" && at <= 0)
      dialog.current?.querySelector("input")?.focus();
    else
      links[
        Math.min(links.length - 1, at + (event.key === "ArrowDown" ? 1 : -1))
      ]?.focus();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => setOpen(false)}
      onKeyDown={onKeyDown}
      // A click on the backdrop lands on the dialog itself.
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
      className="mx-auto mt-[8vh] mb-auto w-[calc(100%-2rem)] max-w-xl rounded-lg bg-ground p-0 text-ink shadow-lg ring-1 ring-rule backdrop:bg-shell/40"
    >
      <div className="flex max-h-[80vh] flex-col">
        <h2 id={titleId} className="sr-only">
          Search messages in {club?.name ?? "this club"}
        </h2>
        <form
          role="search"
          className="flex items-center gap-2 border-b border-rule px-3"
          onSubmit={(event) => {
            event.preventDefault();
            list.current?.querySelector("a")?.focus();
          }}
        >
          <Search
            size={20}
            strokeWidth={1.75}
            aria-hidden="true"
            className="shrink-0 text-ink-2"
          />
          <input
            type="search"
            aria-labelledby={titleId}
            autoComplete="off"
            enterKeyHint="search"
            placeholder={`Search ${club?.name ?? "messages"}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            // The outline would double the dialog's own edge, so it's
            // transparent: only forced colors (Windows High Contrast) paint it.
            className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-transparent -outline-offset-2 focus-visible:outline-2 placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
          />
        </form>
        <p role="status" className="sr-only">
          {found.state === "done" &&
            (results.length === 0
              ? `No messages match ${found.query}.`
              : `${results.length} ${results.length === 1 ? "message" : "messages"} found, newest first.`)}
        </p>

        {found.state === "idle" && (
          <p className="px-4 py-6 text-center text-sm text-ink-2">
            Search every channel and direct message you can see in{" "}
            {club?.name ?? "this club"}.
          </p>
        )}
        {found.state === "searching" && (
          <p className="px-4 py-6 text-center text-sm text-ink-3">Searching…</p>
        )}
        {found.state === "failed" && (
          <p role="alert" className="px-4 py-6 text-center text-sm text-danger">
            Search didn&apos;t work. Check your connection and try again.
          </p>
        )}
        {found.state === "done" && results.length === 0 && (
          <div className="px-4 py-6 text-center">
            <p className="text-sm-strong text-ink">
              No messages match “{found.query}”.
            </p>
            <p className="mt-1 text-sm text-ink-2">
              Every word has to be in the message. Try fewer words, or just the
              start of one. Searching for someone&apos;s name finds the messages
              that mention them.
            </p>
          </div>
        )}
        {results.length > 0 && found.state === "done" && (
          <ul
            ref={list}
            aria-labelledby={titleId}
            className="min-h-0 flex-1 overflow-y-auto p-1"
          >
            {results.map((message) => {
              const channel = channels.find((c) => c.id === message.channelId);
              if (!channel) return null;
              const author = profiles[message.authorId];
              const other = channel.isDm
                ? profiles[channel.memberIds.find((id) => id !== myId) ?? ""]
                : undefined;
              const Icon = channel.isPrivate ? Lock : Hash;
              const parts = searchExcerpt(
                plainBody(message.body, profiles, channels),
                searchWords(found.query),
              );
              return (
                <li key={message.id}>
                  <Link
                    href={`${basePath}/${channel.clubId}/${channel.id}?${
                      message.parentId ? `thread=${message.parentId}&` : ""
                    }m=${message.id}`}
                    onClick={() => dialog.current?.close()}
                    className="flex gap-3 rounded-md px-3 py-2 -outline-offset-2 outline-club-ink hover:bg-card focus-visible:bg-card focus-visible:outline-2"
                  >
                    <Avatar
                      seed={author?.avatarSeed ?? message.authorId}
                      url={author?.avatarUrl}
                      className="mt-0.5 h-7 w-7 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-x-2 text-xs text-ink-2">
                        <span className="truncate text-sm-strong text-ink">
                          {author?.displayName ?? "A former member"}
                        </span>
                        <span className="flex min-w-0 shrink-0 items-center gap-0.5">
                          <span className="sr-only">in</span>
                          {channel.isDm ? (
                            <>your messages with {other?.displayName}</>
                          ) : (
                            <>
                              <Icon
                                size={12}
                                strokeWidth={2}
                                aria-hidden="true"
                              />
                              {channel.isPrivate && (
                                <span className="sr-only">private</span>
                              )}
                              {channel.name}
                            </>
                          )}
                          {message.parentId && <>, in a thread</>}
                        </span>
                        <time
                          dateTime={message.createdAt}
                          className="ml-auto shrink-0 text-ink-3"
                        >
                          {when(message.createdAt)}
                        </time>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-sm text-ink-2">
                        {parts.map((part, index) =>
                          part.match ? (
                            // Not the mention tint, which means "@you": a
                            // matched word is ink, bold and underlined.
                            <mark
                              key={index}
                              className="bg-transparent font-semibold text-ink underline decoration-club-ink decoration-2 underline-offset-2"
                            >
                              {part.text}
                            </mark>
                          ) : (
                            part.text
                          ),
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </dialog>
  );
}
