"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

// A press that opens a sheet can end as a tap on the scrim behind it.
const SETTLE = 400;

// A modal for a few choices: a sheet from the bottom on phones, a small
// panel in the middle on anything wider. The browser's own modal dialog,
// so focus moves in, the page behind is inert, Escape closes it and focus
// goes back to where it was.
export function Sheet({
  open,
  onClose,
  title,
  // Changes when what's inside is swapped for something else, so focus
  // isn't left on a button that's gone.
  view = "",
  children,
}: {
  open: boolean;
  onClose(): void;
  title: string;
  view?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const openedAt = useRef(0);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!open) {
      if (element.open) element.close();
      return;
    }
    if (!element.open) {
      openedAt.current = Date.now();
      element.showModal();
    }
    // With a mouse or trackpad, start in the field if there is one. On a
    // touch screen that would raise the keyboard over the sheet, so focus
    // stays on the close button.
    const field = element.querySelector<HTMLElement>("[data-autofocus]");
    if (field && window.matchMedia("(pointer: fine)").matches) field.focus();
    else element.querySelector<HTMLElement>("[data-close]")?.focus();
  }, [open, view]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the scrim lands on the dialog itself.
      onClick={(event) => {
        if (
          event.target === dialog.current &&
          Date.now() - openedAt.current > SETTLE
        )
          dialog.current.close();
      }}
      className="mx-0 mt-auto mb-0 max-h-[85dvh] w-full max-w-none rounded-t-lg bg-ground p-0 text-ink shadow-sheet backdrop:bg-shell/40 tablet:m-auto tablet:max-h-[min(34rem,85dvh)] tablet:w-[calc(100%-2rem)] tablet:max-w-sm tablet:rounded-lg tablet:shadow-lg tablet:ring-1 tablet:ring-rule"
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col pb-[env(safe-area-inset-bottom)]">
          <span
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-rule-strong tablet:hidden"
          />
          <div className="flex shrink-0 items-center gap-2 py-1 pr-1 pl-4">
            <h2 id={titleId} className="min-w-0 flex-1 text-sm-strong text-ink">
              {title}
            </h2>
            <button
              type="button"
              data-close
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-2 -outline-offset-4 outline-club-ink hover:text-ink focus-visible:outline-2"
            >
              <X size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
