"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { createSupabaseSource } from "@/lib/chat/supabase-source";
import { signOut } from "@/app/(auth)/actions";
import { ChatProvider, useChat } from "./chat-provider";
import { MessageSearch } from "./message-search";
import { PresenceWatch } from "./presence";
import { QuickSwitcher } from "./quick-switcher";

// The signed-in app: the chat, reading from Supabase.
export function MemberChat({ children }: { children: ReactNode }) {
  return (
    <ChatProvider createSource={createSupabaseSource} basePath="/app">
      <Gate>{children}</Gate>
    </ChatProvider>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const status = useChat((state) => state.status);

  if (status === "ready")
    return (
      <>
        {children}
        <QuickSwitcher />
        <MessageSearch />
        <PresenceWatch />
      </>
    );

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
      {status === "loading" ? (
        <p className="text-base text-ink-2">Loading your clubs…</p>
      ) : (
        <>
          <p role="alert" className="text-base text-ink">
            We couldn&apos;t load your clubs.
          </p>
          <div className="flex gap-3">
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <form action={signOut}>
              <Button type="submit" variant="secondary">
                Sign out
              </Button>
            </form>
          </div>
        </>
      )}
    </main>
  );
}
