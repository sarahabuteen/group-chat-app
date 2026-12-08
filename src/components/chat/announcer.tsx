"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "./chat-provider";

// Messages that land within this long are announced together.
const BATCH = 2000;

// New messages are read out from here: a separate, visually hidden, polite
// live region. The message list itself is never live, or history loaded on
// scroll and a channel switch would be read out too.
export function Announcer({ channelId }: { channelId: string }) {
  const messages = useChat((state) => state.messages[channelId]);
  const profiles = useChat((state) => state.profiles);
  const myId = useChat((state) => state.me?.id);
  const [text, setText] = useState("");
  // Ids already here when the channel's history loaded, or announced since.
  const known = useRef<Set<string> | null>(null);
  // The newest time seen so far. Only what's newer is news: older messages
  // loaded on scrolling up are never read out.
  const latest = useRef("");
  const waiting = useRef<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!messages) return;
    const before = latest.current;
    latest.current = messages.at(-1)?.createdAt ?? before;
    if (!known.current) {
      known.current = new Set(messages.map((m) => m.clientId));
      return;
    }

    for (const message of messages) {
      if (known.current.has(message.clientId)) continue;
      known.current.add(message.clientId);
      if (message.createdAt <= before) continue;
      // Your own messages, and thread replies, aren't news here.
      if (message.authorId === myId || message.parentId) continue;
      const name = profiles[message.authorId]?.displayName ?? "Someone";
      waiting.current.push(`${name}: ${message.body}`);
    }
    if (waiting.current.length === 0 || timer.current) return;

    timer.current = setTimeout(() => {
      const batch = waiting.current;
      waiting.current = [];
      timer.current = undefined;
      setText(
        batch.length > 2 ? `${batch.length} new messages` : batch.join(". "),
      );
    }, BATCH);
  }, [messages, profiles, myId]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div aria-live="polite" className="sr-only">
      {text}
    </div>
  );
}
