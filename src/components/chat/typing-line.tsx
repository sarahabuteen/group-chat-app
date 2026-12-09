"use client";

import { useChat } from "./chat-provider";

function sentence(names: string[]) {
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  if (names.length === 3)
    return `${names[0]}, ${names[1]} and ${names[2]} are typing…`;
  return "Several people are typing…";
}

// A fixed line between the conversation and the composer, so it never moves
// the messages. Not announced: typing comes and goes too often for a screen
// reader (guidance/accessibility.md).
export function TypingLine({
  // A channel's id, or a thread's parent message id.
  place,
  // In a thread's narrower column.
  dense = false,
}: {
  place: string;
  dense?: boolean;
}) {
  const typing = useChat((state) => state.typing[place]);
  const profiles = useChat((state) => state.profiles);
  const names = Object.keys(typing ?? {}).map(
    // First names are enough here, and keep the line short.
    (id) => profiles[id]?.displayName.split(" ")[0] ?? "Someone",
  );

  return (
    <p
      className={`flex h-6 shrink-0 items-center gap-2 px-4 text-xs text-ink-2 ${
        dense ? "tablet:px-5" : "tablet:px-6 desktop:px-8"
      }`}
    >
      {names.length > 0 && (
        <>
          <span
            aria-hidden="true"
            className="flex items-center gap-0.5 rounded-md bg-card px-1.5 py-1.5 text-club-ink"
          >
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                style={{ animationDelay: `${dot * 160}ms` }}
                className="h-1 w-1 rounded-full bg-current motion-safe:animate-pulse"
              />
            ))}
          </span>
          {sentence(names)}
        </>
      )}
    </p>
  );
}
