"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { createGuestSource } from "@/lib/chat/guest-source";
import { ChatProvider, useChat } from "./chat-provider";
import { MessageSearch } from "./message-search";
import { PresenceWatch } from "./presence";
import { QuickSwitcher } from "./quick-switcher";

// The guest's app: the same chat, reading from the sample data in this tab.
export function GuestChat({ children }: { children: ReactNode }) {
  return (
    <ChatProvider createSource={createGuestSource} basePath="/guest" guest>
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
        <p className="text-base text-ink-2">Opening the club…</p>
      ) : (
        <>
          <p role="alert" className="text-base text-ink">
            We couldn&apos;t open the guest club.
          </p>
          <div className="flex gap-3">
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Link href="/" className={buttonClass("secondary")}>
              Back to the start
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
