"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Sheet } from "./sheet";

// Light, dark, or whatever the device is set to. The choice is kept on
// this device (not with the account: a phone and a laptop can differ),
// and the script in src/app/layout.tsx applies it before the page paints.
type Choice = "system" | "light" | "dark";

const CHOICES = [
  {
    value: "system",
    label: "Match this device",
    detail: "Light or dark, following your system setting.",
    icon: Monitor,
  },
  { value: "light", label: "Light", detail: "Always light.", icon: Sun },
  { value: "dark", label: "Dark", detail: "Always dark.", icon: Moon },
] as const;

const listeners = new Set<() => void>();

function read(): Choice {
  try {
    const stored = localStorage.getItem("theme");
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

function choose(choice: Choice) {
  try {
    if (choice === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", choice);
  } catch {
    // Storage is off: it lasts until the page is left.
    document.documentElement.dataset.theme =
      choice === "system"
        ? matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : choice;
  }
  (window as { __setTheme?: () => void }).__setTheme?.();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // Another tab changed it.
  const onStorage = () => {
    (window as { __setTheme?: () => void }).__setTheme?.();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// A button on the club color that opens the three choices. Its icon is
// the current one.
export function ThemeModeControl() {
  const choice = useSyncExternalStore(subscribe, read, () => "system" as const);
  const [open, setOpen] = useState(false);
  const current = CHOICES.find((c) => c.value === choice) ?? CHOICES[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Appearance: ${current.label}`}
        title={`Appearance: ${current.label}`}
        className="order-last flex h-11 w-11 shrink-0 items-center justify-center rounded-sm outline-offset-2 outline-accent transition-colors duration-(--motion) ease-out hover:bg-club-deep hover:text-on-club focus-visible:outline-2 tablet:h-9 tablet:w-9"
      >
        <current.icon size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Appearance">
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <div
            role="radiogroup"
            aria-label="Light or dark"
            className="flex flex-col gap-2"
          >
            {CHOICES.map((option) => {
              const chosen = option.value === choice;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  data-autofocus={chosen ? "" : undefined}
                  onClick={() => choose(option.value)}
                  className={`flex min-h-14 items-center gap-3 rounded-md border px-3 py-2 text-left outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out focus-visible:outline-2 ${
                    chosen
                      ? "border-club-ink bg-card"
                      : "border-rule-strong hover:bg-card"
                  }`}
                >
                  <option.icon
                    size={20}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className={chosen ? "text-club-ink" : "text-ink-2"}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm-strong text-ink">
                      {option.label}
                    </span>
                    <span className="block text-xs text-ink-2">
                      {option.detail}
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
            Kept on this device. Every club&apos;s colors work in both.
          </p>
        </div>
      </Sheet>
    </>
  );
}
