"use client";

import { AtSign, Bell, BellOff, Check } from "lucide-react";
import { useState } from "react";
import { NOTIFY_CHOICES } from "@/lib/chat/notify";
import type { Channel, Notify } from "@/lib/chat/types";
import { useChat } from "./chat-provider";
import { Sheet } from "./sheet";

const ICONS = { all: Bell, mentions: AtSign, muted: BellOff };
const NAMES = Object.fromEntries(
  NOTIFY_CHOICES.map((choice) => [choice.value, choice.label]),
) as Record<Notify, string>;

// The bell in a channel's header: one setting, three choices, changed where
// the noise is. The icon is the setting, so it's seen without opening it.
export function NotifyControl({ channel }: { channel: Channel }) {
  const notify = useChat((state) => state.unread[channel.id]?.notify);
  const setNotify = useChat((state) => state.setNotify);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  // Only for a channel you're in: there's nothing to quieten otherwise.
  if (!notify) return null;
  const Icon = ICONS[notify];

  function choose(value: Notify) {
    setFailed(false);
    setNotify(channel.id, value).catch(() => setFailed(true));
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Notifications for this channel: ${NAMES[notify]}`}
        title={`Notifications: ${NAMES[notify]}`}
        className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep focus-visible:outline-2 tablet:h-9 tablet:w-9 tablet:text-ink-2 tablet:outline-club-ink tablet:hover:bg-card tablet:hover:text-ink"
      >
        <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={`Notifications for #${channel.name}`}
      >
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div
            role="radiogroup"
            aria-label="What raises a badge"
            className="flex flex-col gap-2"
          >
            {NOTIFY_CHOICES.map((choice) => {
              const Choice = ICONS[choice.value];
              const chosen = choice.value === notify;
              return (
                // Buttons, not radio inputs, so each press saves and the
                // arrow keys can't change the setting by accident.
                <button
                  key={choice.value}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  data-autofocus={chosen ? "" : undefined}
                  onClick={() => choose(choice.value)}
                  className={`flex min-h-14 items-center gap-3 rounded-md border px-3 py-2 text-left outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out focus-visible:outline-2 ${
                    chosen
                      ? "border-club-ink bg-card"
                      : "border-rule-strong hover:bg-card"
                  }`}
                >
                  <Choice
                    size={20}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className={chosen ? "text-club-ink" : "text-ink-2"}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm-strong text-ink">
                      {choice.label}
                    </span>
                    <span className="block text-xs text-ink-2">
                      {choice.detail}
                    </span>
                  </span>
                  {chosen && (
                    <Check
                      size={20}
                      strokeWidth={2.25}
                      aria-hidden="true"
                      className="shrink-0 text-club-ink"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-ink-3">
            Only you see this. Messages still arrive, and the “new” line still
            marks where you left off.
          </p>
          <p role="alert" className="mt-2 text-sm text-danger">
            {failed &&
              "Couldn't save that. Check your connection and try again."}
          </p>
        </div>
      </Sheet>
    </>
  );
}
