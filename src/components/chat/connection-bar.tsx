"use client";

import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useChat } from "./chat-provider";

// A blip shorter than this never shows: most reconnects are over before
// anyone needs to know.
const PATIENCE = 2000;

// Says when the live connection is down. A polite status, always in the
// page, so a screen reader hears it arrive and hears it clear.
export function ConnectionBar() {
  const connection = useChat((state) => state.connection);
  const down = connection !== "connected";
  // Which connection state has lasted long enough to mention.
  const [shown, setShown] = useState<typeof connection>("connected");

  useEffect(() => {
    const timer = setTimeout(() => setShown(connection), down ? PATIENCE : 0);
    return () => clearTimeout(timer);
  }, [connection, down]);

  const visible = down && shown !== "connected";

  return (
    <div role="status" className="absolute inset-x-0 top-0 z-10">
      {visible && (
        <p className="flex items-center justify-center gap-2 border-b border-rule bg-card px-4 py-1.5 text-sm text-ink">
          <WifiOff
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="shrink-0 text-ink-2"
          />
          {connection === "offline"
            ? "You’re offline. Reconnecting…"
            : "Connecting…"}
        </p>
      )}
    </div>
  );
}
