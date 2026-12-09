"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

// A button that asks before it acts. The dialog is the browser's own
// modal: it traps focus, closes on Escape and returns focus to the button.
export function ConfirmButton({
  label,
  title,
  children,
  confirmLabel,
  pendingLabel,
  onConfirm,
}: {
  label: string;
  title: string;
  // What will happen, in a sentence or two.
  children: ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  // Rejects if it couldn't be done.
  onConfirm(): Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const titleId = useId();

  async function confirm() {
    setPending(true);
    setFailed(false);
    try {
      await onConfirm();
      dialog.current?.close();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="danger"
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg bg-ground p-5 text-ink shadow-lg ring-1 ring-rule backdrop:bg-shell/40"
      >
        <h2 id={titleId} className="text-base-strong text-ink">
          {title}
        </h2>
        <div className="mt-2 text-sm text-ink-2">{children}</div>
        <div role="alert">
          {failed && (
            <p className="mt-3 rounded-md bg-danger-tint p-3 text-sm text-danger">
              That didn&apos;t work. Check your connection and try again.
            </p>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={confirm}
          >
            {pending ? pendingLabel : confirmLabel}
          </Button>
        </div>
      </dialog>
    </>
  );
}
