"use client";

import { useEffect } from "react";
import type { Presence } from "@/lib/chat/types";
import { useChat } from "./chat-provider";

// Away after this long without touching the app.
const AWAY_AFTER = 5 * 60_000;
// Moving the mouse fires constantly: note it at most this often.
const NOTE_EVERY = 1000;
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "wheel", "focus"];

// A filled dot for online, a ring for away, nothing for offline, each edged
// in the color behind it. On the club color they're `presence`; on the
// ground that's too faint, so the ring is `ink-3` and the state is always
// written beside it too.
export function PresenceMark({
  presence,
  on = "club",
}: {
  presence: Presence;
  on?: "club" | "ground";
}) {
  if (presence === "offline") return null;
  const edge = on === "club" ? "ring-club" : "ring-ground";
  const ring =
    on === "club" ? "border-presence bg-club" : "border-ink-3 bg-ground";
  return (
    <span
      aria-hidden="true"
      className={`absolute -right-1 -bottom-1 h-2.5 w-2.5 rounded-full ring-2 ${edge} ${
        presence === "online" ? "bg-presence" : `border-2 ${ring}`
      }`}
    />
  );
}

// Watches for this person using the app: away after five quiet minutes,
// back the moment they do anything. Renders nothing.
export function PresenceWatch() {
  const setAway = useChat((state) => state.setAway);

  useEffect(() => {
    let away = false;
    let noted = 0;
    let timer: ReturnType<typeof setTimeout>;

    const active = () => {
      const now = Date.now();
      if (!away && now - noted < NOTE_EVERY) return;
      noted = now;
      if (away) {
        away = false;
        setAway(false);
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        away = true;
        setAway(true);
      }, AWAY_AFTER);
    };
    // Coming back to the tab counts; leaving it doesn't end anything early.
    const seen = () => {
      if (document.visibilityState === "visible") active();
    };

    active();
    for (const type of ACTIVITY)
      window.addEventListener(type, active, { passive: true });
    document.addEventListener("visibilitychange", seen);
    return () => {
      clearTimeout(timer);
      for (const type of ACTIVITY) window.removeEventListener(type, active);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [setAway]);

  return null;
}
