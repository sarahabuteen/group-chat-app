"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import type { Channel, Profile } from "@/lib/chat/types";
import { useBasePath, useChat } from "./chat-provider";

// Mentions are stored as tokens: <@profile id> and <#channel id>.
const TOKEN = /(<[@#][0-9a-zA-Z_-]+>)/;

// A message as plain text, for copying and quoting: mentions by name,
// and nothing of a channel this person can't see.
export function plainBody(
  body: string,
  profiles: Record<string, Profile>,
  channels: Channel[],
) {
  return body
    .split(TOKEN)
    .map((part) => {
      if (!TOKEN.test(part)) return part;
      const id = part.slice(2, -1);
      if (part[1] === "@")
        return `@${profiles[id]?.displayName ?? "former member"}`;
      const channel = channels.find((c) => c.id === id);
      return channel && !channel.isDm ? `#${channel.name}` : "private channel";
    })
    .join("");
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
    if (!TOKEN.test(part)) return part;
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
