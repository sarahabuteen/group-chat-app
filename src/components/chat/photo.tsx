"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Photo } from "@/lib/chat/types";
import { useChat } from "./chat-provider";

// A stored photo's address is good for an hour, and is asked for once
// however many places show the photo. When one runs out in a long-open
// tab the image fails to load, and that's the cue to ask for another.
const addresses = new Map<string, string>();
const asking = new Map<string, Promise<string>>();

// The photo someone just sent is already in the browser: show it from
// there when the confirmed message arrives, not by downloading it again.
export function rememberPhotoUrl(path: string, url: string) {
  addresses.set(path, url);
}

// Where to show a photo from: at once if it has an address or one is
// remembered, otherwise once storage has signed one.
function usePhotoUrl(photo: Photo) {
  const photoUrl = useChat((state) => state.photoUrl);
  const { path } = photo;
  const [signed, setSigned] = useState<{ path: string; url: string }>();
  const [failed, setFailed] = useState(false);
  // Goes up each time an address stops working, to ask for a new one.
  const [attempt, setAttempt] = useState(0);
  const retried = useRef(false);
  const ready = photo.url ?? (path ? addresses.get(path) : undefined);

  useEffect(() => {
    if (ready || !path) return;
    let stale = false;
    let request = asking.get(path);
    if (!request) {
      request = photoUrl(path).finally(() => asking.delete(path));
      asking.set(path, request);
    }
    request.then(
      (url) => {
        addresses.set(path, url);
        if (!stale) setSigned({ path, url });
      },
      () => stale || setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [ready, path, photoUrl, attempt]);

  return {
    url: ready ?? (signed?.path === path ? signed?.url : undefined),
    failed,
    loaded() {
      retried.current = false;
    },
    // Forget the address and ask again, once for each time it loaded.
    retry() {
      if (!path || retried.current) return setFailed(true);
      retried.current = true;
      addresses.delete(path);
      setSigned(undefined);
      setAttempt((count) => count + 1);
    },
  };
}

// A photo in a message: its space is held from the start, so nothing moves
// when it loads, and selecting it opens it full size.
export function MessagePhoto({
  photo,
  // "Photo from Dele in #thursday-run": what it's called when the sender
  // didn't describe it.
  fallbackAlt,
  tabbable,
}: {
  photo: Photo;
  fallbackAlt: string;
  tabbable: boolean;
}) {
  const { url, failed, loaded, retry } = usePhotoUrl(photo);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const captionId = useId();
  const alt = photo.alt || fallbackAlt;

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  return (
    <>
      <button
        type="button"
        tabIndex={tabbable ? 0 : -1}
        onClick={() => setOpen(true)}
        aria-label={`${alt}. Open full size`}
        style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        // Up to 340px wide on desktop and the full width on phones, and
        // never taller than it is wide by much: a tall screenshot is capped.
        className="mt-1 block max-h-[28rem] w-full max-w-full overflow-hidden rounded-md bg-card outline-offset-2 outline-club-ink focus-visible:outline-2 tablet:max-w-[340px]"
      >
        {url && !failed && (
          // eslint-disable-next-line @next/next/no-img-element -- a signed or in-memory address the image optimizer can't fetch
          <img
            src={photo.small ?? url}
            alt=""
            width={photo.width}
            height={photo.height}
            loading="lazy"
            decoding="async"
            onLoad={loaded}
            onError={retry}
            className="h-full w-full object-cover"
          />
        )}
        {failed && (
          <span className="flex h-full items-center justify-center p-3 text-center text-sm text-ink-2">
            This photo couldn&apos;t be loaded.
          </span>
        )}
      </button>
      {open && (
        <dialog
          ref={dialog}
          aria-label="Photo"
          aria-describedby={captionId}
          onClose={() => setOpen(false)}
          // A click beside the photo closes it, as Escape does.
          onClick={(event) => {
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
          className="m-0 h-dvh max-h-none w-screen max-w-none bg-shell/95 p-0 text-shell-text backdrop:bg-shell"
        >
          <div className="pointer-events-none flex h-full flex-col">
            <div className="pointer-events-auto flex shrink-0 justify-end p-2">
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                aria-label="Close photo"
                className="flex h-11 w-11 items-center justify-center rounded-md text-shell-text -outline-offset-4 outline-accent hover:bg-shell-line focus-visible:outline-2"
              >
                <X size={24} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center px-4">
              {url && (
                // eslint-disable-next-line @next/next/no-img-element -- as above
                <img
                  src={url}
                  alt={alt}
                  width={photo.width}
                  height={photo.height}
                  className="pointer-events-auto max-h-full max-w-full rounded-sm object-contain"
                />
              )}
            </div>
            <p
              id={captionId}
              className="pointer-events-auto shrink-0 p-4 text-center text-sm text-shell-text"
            >
              {alt}
            </p>
          </div>
        </dialog>
      )}
    </>
  );
}
