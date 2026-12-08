"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "@/app/(auth)/actions";
import { useChat } from "@/components/chat/chat-provider";
import { Button } from "@/components/ui/button";

// Opens straight into a conversation: the first channel of the first club.
export function ChatHome() {
  const router = useRouter();
  const me = useChat((state) => state.me);
  const club = useChat((state) => state.clubs[0]);
  const channel = useChat((state) =>
    state.channels.find((c) => c.clubId === club?.id && c.isMember),
  );

  useEffect(() => {
    if (club)
      router.replace(
        channel ? `/app/${club.id}/${channel.id}` : `/app/${club.id}`,
      );
  }, [club, channel, router]);

  if (club) return null;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4 text-center">
      <h1 className="font-display text-display-lg text-ink">
        Hello, {me?.displayName}
      </h1>
      <p className="text-base text-ink-2">
        You&apos;re not in any clubs yet. Starting and joining clubs is coming
        soon.
      </p>
      <form action={signOut}>
        <Button type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </main>
  );
}
