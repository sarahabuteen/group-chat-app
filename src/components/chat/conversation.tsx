"use client";

import { ChevronLeft, Hash, Lock } from "lucide-react";
import Link from "next/link";
import { use, useEffect } from "react";
import { Announcer } from "./announcer";
import { useBasePath, useChat } from "./chat-provider";
import { Composer } from "./composer";
import { ConnectionBar } from "./connection-bar";
import { MessageList } from "./message-list";
import { TypingLine } from "./typing-line";

// Next.js keeps the pages you've left mounted but hidden, so each channel
// keeps its scroll position and draft. That's why the channel comes from
// this page's own params, not from the URL, which changes under it.
export function Conversation({
  params,
}: {
  params: Promise<{ clubId: string; channelId: string }>;
}) {
  const { clubId, channelId } = use(params);
  const basePath = useBasePath();
  const channel = useChat((state) =>
    state.channels.find((c) => c.id === channelId && c.clubId === clubId),
  );
  const openChannel = useChat((state) => state.openChannel);
  // What's waiting in the club's other channels, for the way back on phones.
  const elsewhere = useChat((state) =>
    state.channels.reduce(
      (sum, c) =>
        c.clubId === clubId && c.id !== channelId
          ? sum + (state.unread[c.id]?.count ?? 0)
          : sum,
      0,
    ),
  );

  useEffect(() => {
    if (channel) void openChannel(channel.id);
  }, [channel, openChannel]);

  if (!channel) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-base text-ink">
          This channel doesn&apos;t exist, or you&apos;re not in it.
        </p>
        <Link
          href={`${basePath}/${clubId}`}
          className="font-semibold text-club-ink underline underline-offset-2"
        >
          Back to channels
        </Link>
      </main>
    );
  }

  const Icon = channel.isPrivate ? Lock : Hash;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      {/* A club-colored bar on phones; the plain header from tablets up. */}
      <header className="flex min-h-14 shrink-0 items-center gap-2 bg-club px-2 text-on-club tablet:min-h-0 tablet:items-baseline tablet:gap-3 tablet:border-b tablet:border-rule tablet:bg-ground tablet:px-6 tablet:py-4 tablet:text-ink desktop:px-8">
        <Link
          href={`${basePath}/${clubId}`}
          aria-label={
            elsewhere > 0
              ? `Back to channels, ${elsewhere} unread`
              : "Back to channels"
          }
          className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-sm pr-1 outline-offset-2 outline-accent focus-visible:outline-2 tablet:hidden"
        >
          <ChevronLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          {elsewhere > 0 && (
            <span
              aria-hidden="true"
              className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs-strong text-on-accent"
            >
              {elsewhere > 99 ? "99+" : elsewhere}
            </span>
          )}
        </Link>
        <h1 className="flex min-w-0 items-center gap-1.5 font-display text-[1.5rem] leading-[1.3] font-bold tablet:text-[1.875rem] desktop:text-display-lg">
          <Icon
            aria-hidden="true"
            strokeWidth={2.25}
            className="h-[0.7em] w-[0.7em] shrink-0 text-accent tablet:text-club-ink"
          />
          {channel.isPrivate && <span className="sr-only">private</span>}
          <span className="truncate">{channel.name}</span>
        </h1>
        {channel.topic && (
          <p className="hidden min-w-0 flex-1 truncate text-sm text-ink-2 desktop:block">
            {channel.topic}
          </p>
        )}
      </header>

      {/* The bar lies over the top of the list, so it never moves it. */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <ConnectionBar />
        <MessageList channelId={channel.id} channelName={channel.name} />
      </div>
      <Announcer channelId={channel.id} />
      <TypingLine channelId={channel.id} />
      <Composer channelId={channel.id} channelName={channel.name} />
    </main>
  );
}
