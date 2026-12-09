"use client";

import { Search } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { EMOJI } from "@/lib/chat/emoji";

// The full set, by group, with a search by name. The grid is one Tab stop:
// the arrow keys move through it, the way they would on a keyboard's own
// emoji panel.
export function EmojiPicker({ onPick }: { onPick(emoji: string): void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const statusId = useId();

  const needle = query.trim().toLowerCase();
  const groups = EMOJI.map((group) => ({
    ...group,
    // By the start of any word in the name, so "tor" finds the torch and
    // not the victory hand.
    items: group.items.filter(([, name]) =>
      ` ${name.toLowerCase()}`.includes(` ${needle}`),
    ),
  })).filter((group) => group.items.length > 0);
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);
  const current = Math.min(active, count - 1);

  function onGridKey(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = [
      ...(grid.current?.querySelectorAll<HTMLElement>("button") ?? []),
    ];
    const index = buttons.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    let next = index;
    if (event.key === "ArrowRight") next = index + 1;
    else if (event.key === "ArrowLeft") next = index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      // The nearest emoji in the row below or above, wherever a group's
      // heading falls between them.
      const from = buttons[index].getBoundingClientRect();
      const down = event.key === "ArrowDown";
      const rows = buttons
        .map((button, i) => ({ i, box: button.getBoundingClientRect() }))
        .filter(({ box }) =>
          down ? box.top > from.top + 1 : box.top < from.top - 1,
        );
      const edge = down
        ? Math.min(...rows.map(({ box }) => box.top))
        : Math.max(...rows.map(({ box }) => box.top));
      const row = rows.filter(({ box }) => Math.abs(box.top - edge) < 1);
      next =
        row.sort(
          (a, b) =>
            Math.abs(a.box.left - from.left) - Math.abs(b.box.left - from.left),
        )[0]?.i ?? index;
    } else return;
    event.preventDefault();
    next = Math.max(0, Math.min(buttons.length - 1, next));
    setActive(next);
    buttons[next].focus();
  }

  // Where each group starts in the run of buttons.
  const starts = groups.map((_, g) =>
    groups.slice(0, g).reduce((sum, group) => sum + group.items.length, 0),
  );
  return (
    <>
      <div className="mx-4 mb-2 flex shrink-0 items-center gap-2 rounded-md border border-rule-control px-2.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-club-ink">
        <Search
          size={18}
          strokeWidth={1.75}
          aria-hidden="true"
          className="shrink-0 text-ink-2"
        />
        <input
          type="text"
          data-autofocus
          aria-label="Search emoji by name"
          aria-describedby={statusId}
          autoComplete="off"
          placeholder="Search emoji"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            // Enter takes the first match; down goes into the grid.
            const first = groups[0]?.items[0]?.[0];
            if (event.key === "Enter" && needle && first) onPick(first);
            else if (event.key === "ArrowDown")
              grid.current?.querySelector<HTMLElement>("button")?.focus();
            else return;
            event.preventDefault();
          }}
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3 tablet:h-10"
        />
      </div>
      <p id={statusId} role="status" className="sr-only">
        {needle && (count === 0 ? "No emoji match." : `${count} emoji.`)}
      </p>
      <div
        ref={grid}
        onKeyDown={onGridKey}
        className="min-h-0 flex-1 overflow-y-auto px-3 pb-3"
      >
        {count === 0 && (
          <p className="py-6 text-center text-sm text-ink-2">
            No emoji match “{query.trim()}”.
          </p>
        )}
        {groups.map((group, g) => (
          <section key={group.group} aria-label={group.group}>
            <h3 className="px-1 pt-2 pb-1 font-display text-display-xs text-ink-3 uppercase">
              {group.group}
            </h3>
            <div className="grid grid-cols-8">
              {group.items.map(([emoji, name], i) => {
                const mine = starts[g] + i;
                return (
                  <button
                    key={emoji}
                    type="button"
                    tabIndex={mine === current ? 0 : -1}
                    aria-label={name}
                    title={name}
                    onClick={() => onPick(emoji)}
                    onFocus={() => setActive(mine)}
                    className="flex aspect-square items-center justify-center rounded-md text-[1.375rem] leading-none -outline-offset-2 outline-club-ink hover:bg-card focus-visible:outline-2"
                  >
                    <span aria-hidden="true">{emoji}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
