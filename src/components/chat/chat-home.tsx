"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "@/app/(auth)/actions";
import { useBasePath, useChat } from "@/components/chat/chat-provider";
import { Button, buttonClass } from "@/components/ui/button";

// Opens straight into a conversation: the first channel of the first club.
export function ChatHome() {
  const router = useRouter();
  const basePath = useBasePath();
  const me = useChat((state) => state.me);
  const club = useChat((state) => state.clubs[0]);
  const channel = useChat((state) =>
    state.channels.find((c) => c.clubId === club?.id && c.isMember && !c.isDm),
  );

  useEffect(() => {
    if (club)
      router.replace(
        channel
          ? `${basePath}/${club.id}/${channel.id}`
          : `${basePath}/${club.id}`,
      );
  }, [club, channel, router, basePath]);

  if (club) return null;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4 text-center">
      <h1 className="font-display text-display-lg text-ink">
        Hello, {me?.displayName}
      </h1>
      <p className="text-base text-ink-2">
        You&apos;re not in any clubs yet. Start one, or open an invite link
        someone has sent you.
      </p>
      <Link href={`${basePath}/new`} className={buttonClass()}>
        Start a club
      </Link>
      <Link
        href={`${basePath}/settings`}
        className="text-sm font-semibold text-club-ink underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2"
      >
        Edit your profile
      </Link>
      <form action={signOut}>
        <Button type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </main>
  );
}
