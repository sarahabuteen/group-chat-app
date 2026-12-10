"use client";

import { useId, useState } from "react";
import type { LinkPreview } from "@/lib/chat/types";

// What a message's first link leads to: one link, named by the page's
// title. The image is decoration, and loads from the page's own server
// without saying which conversation it's being shown in.
export function LinkPreviewCard({
  preview,
  tabbable = true,
}: {
  preview: LinkPreview;
  tabbable?: boolean;
}) {
  const id = useId();
  // An image that won't load takes its space away with it.
  const [broken, setBroken] = useState(false);
  const { image } = preview;

  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      tabIndex={tabbable ? 0 : -1}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-more`}
      className="mt-1.5 flex w-full max-w-[28rem] flex-col overflow-hidden rounded-md border border-rule bg-ground outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out hover:bg-card focus-visible:outline-2"
    >
      {image && !broken && (
        // Always the shape link images are made for, so the space is
        // held whether or not the page said how big its image is.
        <span className="block aspect-[1.91/1] w-full bg-card">
          {/* eslint-disable-next-line @next/next/no-img-element -- on someone else's server, at an address not known ahead of time */}
          <img
            src={image.url}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover"
          />
        </span>
      )}
      <span className="flex flex-col gap-0.5 px-3 py-2.5">
        <span
          id={`${id}-title`}
          className="line-clamp-2 text-sm-strong text-ink"
        >
          {preview.title}
        </span>
        <span id={`${id}-more`} className="flex flex-col gap-0.5">
          {preview.description && (
            <span className="line-clamp-2 text-sm text-ink-2">
              {preview.description}
            </span>
          )}
          <span className="truncate text-xs text-ink-2">
            {preview.siteName ?? new URL(preview.url).hostname}
            <span className="sr-only"> (opens in a new tab)</span>
          </span>
        </span>
      </span>
    </a>
  );
}
