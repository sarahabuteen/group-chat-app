"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { findLinks } from "@/lib/chat/links";
import { useBasePath, useChat } from "./chat-provider";

// Mentions are stored as tokens: <@profile id> and <#channel id>.
const TOKEN = /(<[@#][0-9a-zA-Z_-]+>)/;

// Kept here for the components that already import it from this file.
export { plainBody } from "@/lib/chat/search";

// Plain text with its web addresses made into links. They open in a new
// tab, and the site they go to isn't told where the visitor came from.
function WithLinks({ text, tabbable }: { text: string; tabbable: boolean }) {
  const links = findLinks(text);
  if (links.length === 0) return text;
  return (
    <>
      {links.map(({ start, url }, index) => {
        const before = text.slice(index ? links[index - 1].end : 0, start);
        return (
          <Fragment key={start}>
            {before}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              tabIndex={tabbable ? 0 : -1}
              className="text-club-ink underline underline-offset-2 outline-offset-2 outline-club-ink hover:no-underline focus-visible:outline-2"
            >
              {url}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Fragment>
        );
      })}
      {text.slice(links[links.length - 1].end)}
    </>
  );
}

export function MessageBody({
  body,
  // Whether Tab can reach the links here: only in the message list's
  // current message, so the list stays one Tab stop.
  tabbable = true,
}: {
  body: string;
  tabbable?: boolean;
}) {
  const profiles = useChat((state) => state.profiles);
  const channels = useChat((state) => state.channels);
  const basePath = useBasePath();

  return body.split(TOKEN).map((part, index) => {
    if (!TOKEN.test(part))
      return <WithLinks key={index} text={part} tabbable={tabbable} />;
    const id = part.slice(2, -1);

    if (part[1] === "@") {
      // The @ and the weight set a mention apart, not the color alone.
      return (
        <span
          key={index}
          className="rounded-xs bg-mention px-0.5 font-semibold text-ink"
        >
          @{profiles[id]?.displayName ?? "former member"}
        </span>
      );
    }

    const channel = channels.find((c) => c.id === id);
    if (!channel || channel.isDm) {
      // A channel this person can't see has no name here. A deleted one
      // reads the same: telling them apart would mean asking the database
      // about channels this person isn't allowed to know of.
      return (
        <span key={index} className="font-semibold text-ink-2">
          <Lock
            size={14}
            strokeWidth={1.75}
            aria-hidden="true"
            className="mr-0.5 inline align-[-0.125em]"
          />
          private channel
        </span>
      );
    }
    return (
      <Link
        key={index}
        href={`${basePath}/${channel.clubId}/${channel.id}`}
        tabIndex={tabbable ? 0 : -1}
        className="font-semibold text-club-ink outline-offset-2 outline-club-ink hover:underline focus-visible:outline-2"
      >
        {channel.isPrivate ? (
          <>
            <Lock
              size={14}
              strokeWidth={1.75}
              aria-hidden="true"
              className="mr-0.5 inline align-[-0.125em]"
            />
            <span className="sr-only">private </span>
          </>
        ) : (
          "#"
        )}
        {channel.name}
      </Link>
    );
  });
}
