"use client";

import { Hash, Lock } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { useBasePath, useChat } from "./chat-provider";
import { SubpageHeader } from "./subpage-header";

// Every channel in the club this person may see: the public ones, joined
// or not, and the private ones they're in. This is where you join one.
export function ClubChannels({
  params,
}: {
  params: Promise<{ clubId: string }>;
}) {
  const { clubId } = use(params);
  const basePath = useBasePath();
  const all = useChat((state) => state.channels);
  const joinChannel = useChat((state) => state.joinChannel);
  const [joining, setJoining] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const channels = all.filter((c) => c.clubId === clubId && !c.isDm);

  async function join(channelId: string) {
    setJoining(channelId);
    setFailed(undefined);
    try {
      await joinChannel(channelId);
    } catch {
      setFailed(channelId);
    } finally {
      setJoining(undefined);
    }
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <SubpageHeader
        title="Browse channels"
        backHref={`${basePath}/${clubId}`}
        backLabel="Back to your channels"
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 tablet:px-6 desktop:px-8">
        <div className="flex max-w-2xl flex-col gap-6">
          <Link
            href={`${basePath}/${clubId}/channels/new`}
            className={`${buttonClass()} self-start`}
          >
            New channel
          </Link>

          {channels.length === 0 ? (
            <p className="text-base text-ink-2">
              This club has no channels yet. Start the first one.
            </p>
          ) : (
            <ul className="flex flex-col border-t border-rule">
              {channels.map((channel) => {
                const Icon = channel.isPrivate ? Lock : Hash;
                const members = channel.memberIds.length;
                return (
                  <li
                    key={channel.id}
                    className="flex items-center gap-4 border-b border-rule py-3"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <Link
                        href={`${basePath}/${clubId}/${channel.id}`}
                        className="flex items-center gap-1.5 self-start text-base-strong text-ink outline-offset-2 outline-club-ink hover:underline focus-visible:outline-2"
                      >
                        <Icon
                          size={16}
                          strokeWidth={1.75}
                          aria-hidden="true"
                          className="shrink-0 text-club-ink"
                        />
                        {channel.isPrivate && (
                          <span className="sr-only">private</span>
                        )}
                        <span className="truncate">{channel.name}</span>
                      </Link>
                      <p className="text-sm text-ink-2">
                        {members} {members === 1 ? "member" : "members"}
                        {channel.isMember && " · Joined"}
                        {channel.topic && ` · ${channel.topic}`}
                      </p>
                      <p role="alert" className="text-sm text-danger">
                        {failed === channel.id &&
                          "Couldn't join. Check your connection and try again."}
                      </p>
                    </div>
                    {!channel.isMember && (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={joining === channel.id}
                        aria-label={`Join ${channel.name}`}
                        onClick={() => join(channel.id)}
                      >
                        {joining === channel.id ? "Joining…" : "Join"}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
