"use client";

import { Hash, Lock, Search } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { badges } from "@/lib/chat/notify";
import type { Club } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useBasePath, useChat } from "./chat-provider";
import { Crest } from "./crest";

// How the button in the channel list opens the switcher, which lives
// outside it.
const OPEN_EVENT = "usuals:quick-switcher";
export const openQuickSwitcher = () =>
  window.dispatchEvent(new Event(OPEN_EVENT));

const MAX_RESULTS = 30;

type Item = {
  key: string;
  href: string;
  // What's typed against, and shown.
  name: string;
  club: Club;
  kind: "club" | "channel" | "private" | "dm";
  avatar?: { seed: string; url: string | null };
  unread: number;
};

// Jump to any club, channel or DM by typing a few letters (Ctrl or Cmd+K).
// A modal dialog holding a combobox: focus stays in the field, the arrow
// keys move through the list, Enter goes, Escape closes and puts focus
// back where it was.
export function QuickSwitcher() {
  const router = useRouter();
  const basePath = useBasePath();
  const { clubId: currentClubId } = useParams<{ clubId?: string }>();
  const clubs = useChat((state) => state.clubs);
  const channels = useChat((state) => state.channels);
  const profiles = useChat((state) => state.profiles);
  const unread = useChat((state) => state.unread);
  const myId = useChat((state) => state.me?.id);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const titleId = useId();

  useEffect(() => {
    const show = () => {
      if (dialog.current?.open) return;
      setQuery("");
      setActive(0);
      setOpen(true);
      dialog.current?.showModal();
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== "k" ||
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else show();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, []);

  // Only worked out while it's open.
  const items: Item[] = !open
    ? []
    : clubs.flatMap((club) => [
        {
          key: club.id,
          href: `${basePath}/${club.id}`,
          name: club.name,
          club,
          kind: "club" as const,
          unread: 0,
        },
        ...channels
          .filter((c) => c.clubId === club.id && c.isMember)
          .flatMap((channel): Item[] => {
            const base = {
              key: channel.id,
              href: `${basePath}/${club.id}/${channel.id}`,
              club,
              unread: badges(unread[channel.id]).count,
            };
            if (!channel.isDm)
              return [
                {
                  ...base,
                  name: channel.name,
                  kind: channel.isPrivate ? "private" : "channel",
                },
              ];
            const other =
              profiles[channel.memberIds.find((id) => id !== myId) ?? ""];
            // The same DMs the list shows: ones with something in them,
            // with someone still in the club.
            if (
              !other ||
              !club.memberIds.includes(other.id) ||
              (channel.lastMessageAt === null && base.unread === 0)
            )
              return [];
            return [
              {
                ...base,
                name: other.displayName,
                kind: "dm",
                avatar: { seed: other.avatarSeed, url: other.avatarUrl },
              },
            ];
          }),
      ]);

  const needle = query.trim().toLowerCase();
  const rank = (item: Item) => {
    const name = item.name.toLowerCase();
    // Best first: what's waiting for you, then where you are, then a name
    // that starts with what was typed.
    return (
      (item.unread > 0 ? 0 : 4) +
      (item.club.id === currentClubId ? 0 : 2) +
      (needle && name.startsWith(needle) ? 0 : 1)
    );
  };
  const results = items
    .filter(
      (item) =>
        !needle ||
        item.name.toLowerCase().includes(needle) ||
        item.club.name.toLowerCase().includes(needle),
    )
    .map((item, index) => ({ item, index, rank: rank(item) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, MAX_RESULTS)
    .map(({ item }) => item);
  const current = Math.min(active, results.length - 1);

  function go(item: Item | undefined) {
    if (!item) return;
    dialog.current?.close();
    router.push(item.href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const last = results.length - 1;
    if (event.key === "ArrowDown") setActive(current >= last ? 0 : current + 1);
    else if (event.key === "ArrowUp")
      setActive(current <= 0 ? last : current - 1);
    else if (event.key === "Home" && results.length) setActive(0);
    else if (event.key === "End" && results.length) setActive(last);
    else if (event.key === "Enter") go(results[current]);
    else return;
    event.preventDefault();
  }

  // Keep the chosen row in view as the arrow keys move through a long list.
  useEffect(() => {
    if (open)
      document
        .getElementById(`${listId}-${current}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, current, listId]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => setOpen(false)}
      // A click on the backdrop lands on the dialog itself.
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
      className="mx-auto mt-[12vh] mb-auto w-[calc(100%-2rem)] max-w-lg rounded-lg bg-ground p-0 text-ink shadow-lg ring-1 ring-rule backdrop:bg-shell/40"
    >
      {/* Always here, so opening the dialog puts focus in the field. */}
      <div className="flex max-h-[70vh] flex-col">
        <h2 id={titleId} className="sr-only">
          Jump to a club, channel or direct message
        </h2>
        <div className="flex items-center gap-2 border-b border-rule px-3">
          <Search
            size={20}
            strokeWidth={1.75}
            aria-hidden="true"
            className="shrink-0 text-ink-2"
          />
          <input
            type="text"
            role="combobox"
            aria-labelledby={titleId}
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              results.length ? `${listId}-${current}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
            placeholder="Jump to…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            // The outline would double the dialog's own edge.
            className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
          />
        </div>
        <p role="status" className="sr-only">
          {results.length === 0
            ? "Nothing matches."
            : `${results.length} ${results.length === 1 ? "result" : "results"}.`}
        </p>
        {results.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-ink-2">
            Nothing matches “{query.trim()}”.
          </p>
        ) : (
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={titleId}
            className="min-h-0 flex-1 overflow-y-auto p-1"
          >
            {results.map((item, index) => (
              <li
                key={item.key}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === current}
                // Keeps the focus in the field while choosing by pointer.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => go(item)}
                onMouseMove={() => setActive(index)}
                className={`flex h-11 cursor-pointer items-center gap-2.5 rounded-sm px-2 text-sm text-ink tablet:h-10 ${
                  index === current ? "bg-card" : ""
                }`}
              >
                <Mark item={item} />
                <span
                  className={`min-w-0 truncate ${item.unread > 0 || index === current ? "font-semibold" : ""}`}
                >
                  {item.kind === "private" && (
                    <span className="sr-only">private </span>
                  )}
                  {item.name}
                </span>
                <span className="min-w-0 flex-1 truncate text-ink-2">
                  {item.kind === "club"
                    ? "Club"
                    : item.kind === "dm"
                      ? `Direct message · ${item.club.name}`
                      : item.club.name}
                </span>
                {item.unread > 0 && (
                  <span className="shrink-0 text-xs-strong text-ink">
                    {item.unread > 99 ? "99+" : item.unread}
                    <span className="sr-only"> unread</span>
                    <span aria-hidden="true"> new</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}

// What kind of place a row is: a club's crest in its own colors, a person's
// face, or a # or lock.
function Mark({ item }: { item: Item }) {
  if (item.kind === "club")
    return (
      <span
        data-club={item.club.colors.pair}
        style={
          {
            "--club": item.club.colors.club,
            "--accent": item.club.colors.accent,
          } as CSSProperties
        }
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs bg-club text-accent"
      >
        <Crest crest={item.club.crest} size={14} />
      </span>
    );
  if (item.avatar)
    return (
      <Avatar
        seed={item.avatar.seed}
        url={item.avatar.url}
        className="h-6 w-6 rounded-xs"
      />
    );
  const Icon = item.kind === "private" ? Lock : Hash;
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center text-ink-2">
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}
