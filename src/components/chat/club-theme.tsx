"use client";

import { Check, Hash, TriangleAlert } from "lucide-react";
import { use, useId, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { PAIRS } from "@/lib/chat/clubs";
import {
  checkTheme,
  isHex,
  nearestPassing,
  themeVars,
  type Colors,
  type Mode,
} from "@/lib/chat/theme";
import type { Club } from "@/lib/chat/types";
import { useBasePath, useChat, useIsGuest } from "./chat-provider";
import { Crest } from "./crest";
import { SubpageHeader } from "./subpage-header";

// The curated pairs' colors, to start a custom theme from one of them.
// (tokens.css has them too, as CSS; keep the two in step.)
const PAIR_COLORS: Record<string, Colors> = {
  towpath: { club: "#1e4a36", accent: "#ffd60a" },
  slate: { club: "#24273d", accent: "#ff8a3d" },
  oxblood: { club: "#6b1f2a", accent: "#f2b33d" },
  petrol: { club: "#0f3d5c", accent: "#f0584f" },
  plum: { club: "#3b1f4a", accent: "#7ee0b5" },
  midnight: { club: "#1f2a68", accent: "#ff9ec4" },
  lagoon: { club: "#0d4a47", accent: "#ffb088" },
  cocoa: { club: "#4a2d1e", accent: "#8ed1ff" },
};

const ratio = (value: number) => `${value.toFixed(1)}:1`;

// A club's theme: one of the ready-made pairs, or any two colors. The
// preview shows the real thing in light and dark as the colors change,
// and the checks say, in words, where a pair would be hard to read. A
// pair that fails can't be saved; the nearest one that passes is offered.
export function ClubTheme({ params }: { params: Promise<{ clubId: string }> }) {
  const { clubId } = use(params);
  const basePath = useBasePath();
  const guest = useIsGuest();
  const club = useChat((state) => state.clubs.find((c) => c.id === clubId));
  const myId = useChat((state) => state.me?.id);

  // The shell around this page says so when the club isn't there.
  if (!club) return null;
  const allowed = guest || club.ownerId === myId;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <SubpageHeader
        title="Club theme"
        backHref={
          guest ? `${basePath}/${clubId}` : `${basePath}/${clubId}/settings`
        }
        backLabel={guest ? "Back to channels" : "Back to club settings"}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 tablet:px-6 desktop:px-8">
        {allowed ? (
          // A fresh editor if the club's colors change under it.
          <Editor
            key={`${club.colors.pair}|${club.colors.club}|${club.colors.accent}`}
            club={club}
            guest={guest}
          />
        ) : (
          <p className="text-base text-ink-2">
            Only the club&apos;s owner can change its theme.
          </p>
        )}
      </div>
    </main>
  );
}

function Editor({ club, guest }: { club: Club; guest: boolean }) {
  const setClubColors = useChat((state) => state.setClubColors);
  const [pair, setPair] = useState(club.colors.pair);
  const [colors, setColors] = useState<Colors>({
    club: club.colors.club.toLowerCase(),
    accent: club.colors.accent.toLowerCase(),
  });
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">(
    "idle",
  );
  const checksId = useId();

  const valid = isHex(colors.club) && isHex(colors.accent);
  const checks = valid ? checkTheme(colors) : [];
  const failing = checks.filter((check) => !check.passes);
  const suggestion =
    valid && failing.length > 0 ? nearestPassing(colors) : null;
  const blocked = !valid || failing.length > 0;
  const changed =
    pair !== club.colors.pair ||
    colors.club !== club.colors.club.toLowerCase() ||
    colors.accent !== club.colors.accent.toLowerCase();

  function pick(next: Colors, nextPair = "custom") {
    setColors(next);
    setPair(nextPair);
    setState("idle");
  }

  async function save() {
    if (blocked || state === "saving") return;
    setState("saving");
    try {
      await setClubColors(club.id, { pair, ...colors });
      setState("saved");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="grid max-w-5xl gap-10 desktop:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        noValidate
        className="flex flex-col gap-8"
      >
        {guest && (
          <p className="rounded-md bg-card p-3 text-sm text-ink-2">
            Try it: the club changes in this tab only, and is back to its own
            colors when you reload.
          </p>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm-strong text-ink">
            Ready-made pairs
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {PAIRS.map((option) => (
              <label key={option.id} className="relative">
                <input
                  type="radio"
                  name="pair"
                  value={option.id}
                  checked={pair === option.id}
                  onChange={() => pick(PAIR_COLORS[option.id], option.id)}
                  className="peer sr-only"
                />
                <span
                  data-club={option.id}
                  className="flex h-11 cursor-pointer items-center gap-2 rounded-md bg-club px-2.5 text-sm-strong text-on-club outline-offset-2 outline-club-ink peer-focus-visible:outline-2 dark:border dark:border-club-ink"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs bg-accent text-club">
                    {pair === option.id ? (
                      <Check size={16} strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                      <Crest crest={club.crest} size={14} />
                    )}
                  </span>
                  <span className="truncate">{option.name}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-sm-strong text-ink">
            Your own colors
            {pair === "custom" && (
              <span className="ml-2 font-regular text-ink-2">(in use)</span>
            )}
          </legend>
          <ColorField
            label="Main color"
            hint="The channel list, buttons and links. Dark works best."
            value={colors.club}
            onChange={(club) => pick({ ...colors, club })}
            describedBy={checksId}
          />
          <ColorField
            label="Accent"
            hint="The crest, unread counts and focus rings. Light and bright works best."
            value={colors.accent}
            onChange={(accent) => pick({ ...colors, accent })}
            describedBy={checksId}
          />
        </fieldset>

        <section id={checksId} className="flex flex-col gap-3">
          <h2 className="text-sm-strong text-ink">Can everyone read it?</h2>
          {/* Said as it changes, without moving focus from the color. */}
          <div role="status" className="flex flex-col gap-3">
            {!valid ? (
              <p className="text-sm text-ink-2">
                Write each color as # and six digits or letters, like #1e4a36.
              </p>
            ) : failing.length === 0 ? (
              <p className="flex items-start gap-2 text-sm text-ink">
                <Check
                  size={18}
                  strokeWidth={2.25}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-club-ink"
                />
                Yes. All {checks.length} pairings of text and background pass,
                in light and dark.
              </p>
            ) : (
              <>
                <p className="flex items-start gap-2 text-sm text-danger">
                  <TriangleAlert
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  <span>
                    Not yet: {failing.length} of {checks.length} pairings would
                    be hard to read, so these colors can&apos;t be saved.
                  </span>
                </p>
                <ul className="flex flex-col gap-2">
                  {failing.map((check) => (
                    <li
                      key={`${check.mode}|${check.what}`}
                      className="rounded-md border border-rule-strong p-3 text-sm text-ink"
                    >
                      <span className="font-semibold">{check.what}</span>
                      {check.mode === "dark" && " in dark mode"}:{" "}
                      {ratio(check.ratio)}, and it needs {ratio(check.needs)}.{" "}
                      <span className="text-ink-2">{check.fix}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          {suggestion && (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => pick(suggestion)}
                className="gap-2"
              >
                <span
                  aria-hidden="true"
                  className="flex overflow-hidden rounded-xs border border-rule-strong"
                >
                  <span
                    className="h-4 w-4"
                    style={{ background: suggestion.club }}
                  />
                  <span
                    className="h-4 w-4"
                    style={{ background: suggestion.accent }}
                  />
                </span>
                Use the nearest colors that work
              </Button>
              <p className="text-xs text-ink-3">
                The same hues, moved lighter or darker until everything passes.
              </p>
            </div>
          )}
          {valid && (
            <details className="text-sm text-ink-2">
              <summary className="cursor-pointer rounded-xs outline-offset-2 outline-club-ink focus-visible:outline-2">
                Every pairing measured
              </summary>
              <ul className="mt-2 flex flex-col gap-1">
                {checks.map((check) => (
                  <li
                    key={`${check.mode}|${check.what}`}
                    className="flex justify-between gap-3"
                  >
                    <span>
                      {check.what}
                      {check.mode === "dark" && " (dark)"}
                    </span>
                    <span
                      className={`shrink-0 ${check.passes ? "" : "font-semibold text-danger"}`}
                    >
                      {ratio(check.ratio)} of {ratio(check.needs)}
                      <span className="sr-only">
                        {check.passes ? ", passes" : ", fails"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            aria-disabled={blocked || !changed}
            className={blocked || !changed ? "opacity-60" : ""}
          >
            {state === "saving"
              ? "Saving…"
              : guest
                ? "Try this theme"
                : "Save theme"}
          </Button>
          <p role="status" className="text-sm text-ink-2">
            {state === "saved" &&
              (guest ? "The club is wearing it now." : "Saved.")}
          </p>
          <p role="alert" className="text-sm text-danger">
            {state === "failed" &&
              "That didn't save. Check your connection and try again."}
          </p>
        </div>
      </form>

      <section aria-labelledby={`${checksId}-preview`} className="min-w-0">
        <h2 id={`${checksId}-preview`} className="mb-3 text-sm-strong text-ink">
          Preview
        </h2>
        {valid ? (
          <div className="grid gap-4 tablet:grid-cols-2 desktop:grid-cols-1 wide:grid-cols-2">
            <Preview club={club} colors={colors} mode="light" />
            <Preview club={club} colors={colors} mode="dark" />
          </div>
        ) : (
          <p className="text-sm text-ink-2">
            The preview comes back when both colors are complete.
          </p>
        )}
      </section>
    </div>
  );
}

// One color: the browser's own picker beside the value as text, so it can
// be chosen by eye or pasted from a brand guide.
function ColorField({
  label,
  hint,
  value,
  onChange,
  describedBy,
}: {
  label: string;
  hint: string;
  value: string;
  onChange(value: string): void;
  describedBy: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`${label}, picker`}
          value={isHex(value) ? value : "#000000"}
          onChange={(event) => onChange(event.target.value.toLowerCase())}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-sm border border-rule-control bg-ground p-1 outline-offset-2 outline-club-ink focus-visible:outline-2 tablet:h-9"
        />
        <input
          id={id}
          type="text"
          value={value}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-describedby={`${id}-hint ${describedBy}`}
          aria-invalid={!isHex(value)}
          onChange={(event) => {
            const typed = event.target.value.trim().toLowerCase();
            onChange(typed && !typed.startsWith("#") ? `#${typed}` : typed);
          }}
          className="h-11 w-32 rounded-sm border border-rule-control bg-ground px-3 text-base text-ink outline-offset-2 outline-club-ink focus-visible:border-club-ink focus-visible:outline-2 tablet:h-9"
        />
      </div>
      <p id={`${id}-hint`} className="text-xs text-ink-3">
        {hint}
      </p>
    </div>
  );
}

// A piece of the club as it would look: the channel list, the meet-up, a
// message and a button, in one mode. Every token is set here by hand, so
// light and dark can sit side by side whatever the page itself is in. It
// shows the colors exactly as picked, failures included: that's the point.
function Preview({
  club,
  colors,
  mode,
}: {
  club: Club;
  colors: Colors;
  mode: Mode;
}) {
  return (
    <div
      role="img"
      aria-label={`${club.name} in ${mode} mode with these colors`}
      style={themeVars(colors, mode) as CSSProperties}
      className="overflow-hidden rounded-lg bg-ground text-ink ring-1 ring-rule select-none"
    >
      <div aria-hidden="true">
        <p className="bg-ground px-3 pt-2 font-display text-display-2xs text-ink-3 uppercase">
          {mode}
        </p>
        <div className="m-3 mt-2 overflow-hidden rounded-md bg-club text-on-club-muted">
          <div className="flex items-center gap-2.5 px-3 pt-3 pb-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-club">
              <Crest crest={club.crest} size={18} />
            </span>
            <p className="min-w-0">
              <span className="block truncate font-display text-display-sm text-on-club">
                {club.name}
              </span>
              <span className="text-xs">{club.memberIds.length} members</span>
            </p>
          </div>
          <ul className="flex flex-col gap-0.5 px-1.5 pb-2 text-sm">
            <li className="flex h-8 items-center gap-1.5 rounded-sm bg-club-active px-2 font-semibold text-on-club">
              <Hash size={14} strokeWidth={1.75} /> this-week
            </li>
            <li className="flex h-8 items-center gap-1.5 rounded-sm px-2 font-semibold text-on-club">
              <Hash size={14} strokeWidth={1.75} /> plans
              <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs-strong text-on-accent">
                4
              </span>
            </li>
            <li className="flex h-8 items-center gap-1.5 rounded-sm bg-club-deep px-2">
              <Hash size={14} strokeWidth={1.75} /> off-topic
            </li>
          </ul>
        </div>
        <div className="mx-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-md bg-card px-3 py-2 font-display text-display-xs uppercase">
          <span
            className={`rounded-xs bg-club px-1.5 py-1 text-on-club ${mode === "dark" ? "border border-club-ink" : ""}`}
          >
            Today
          </span>
          <span>In 45 min</span>
          <span className="text-ink-3">11 going</span>
          <span
            className={`ml-auto flex h-7 items-center gap-1 rounded-sm bg-club px-2.5 font-text text-xs-strong text-on-club normal-case ${mode === "dark" ? "border border-club-ink" : ""}`}
          >
            <Check size={14} strokeWidth={2.25} /> I&apos;m going
          </span>
        </div>
        <div className="flex flex-col gap-1 px-3 py-3 text-sm">
          <p className="flex items-baseline gap-2">
            <span className="font-bold">Sam</span>
            <span className="font-display text-display-2xs text-ink-3 uppercase">
              18:07
            </span>
          </p>
          <p>
            Route&apos;s up in{" "}
            <span className="font-semibold text-club-ink"># plans</span>.{" "}
            <span className="rounded-xs bg-mention px-0.5 font-semibold">
              @Robin
            </span>{" "}
            are you leading?
          </p>
          <p className="text-xs text-ink-2">Robin is typing…</p>
        </div>
        <p className="mx-3 mb-3 flex h-9 items-center rounded-md border border-rule-control px-3 text-sm text-ink-3">
          Message #this-week
        </p>
      </div>
    </div>
  );
}
