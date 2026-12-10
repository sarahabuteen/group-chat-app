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

// Above the app the whole time, on every screen size: this is a guest
// view, nothing is kept, and here's the way to an account. It's the
// product's own strip, so it stays neutral whichever club is open.
function GuestBanner() {
  return (
    <aside
      aria-label="Guest view"
      className="flex shrink-0 items-center justify-between gap-3 bg-shell pr-1.5 pl-4 text-sm text-shell-text tablet:pr-3"
    >
      <p className="min-w-0 truncate">
        <span className="font-semibold">You&apos;re a guest.</span> Nothing
        <span className="max-tablet:hidden"> you do here</span> is saved.
      </p>
      {/* A full-height touch target around a smaller button. */}
      <Link
        href="/sign-up"
        className="group flex h-11 shrink-0 items-center px-1.5 outline-none tablet:h-10"
      >
        <span className="flex h-8 items-center rounded-sm bg-white px-3 text-sm-strong text-shell outline-offset-2 outline-white transition-colors duration-(--motion) ease-out group-hover:bg-shell-text group-focus-visible:outline-2">
          Sign up
        </span>
      </Link>
    </aside>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const status = useChat((state) => state.status);

  if (status === "ready")
    return (
      <div className="flex h-dvh flex-col">
        <GuestBanner />
        {children}
        <QuickSwitcher />
        <MessageSearch />
        <PresenceWatch />
      </div>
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
