"use client";

import { SendHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { useChat } from "./chat-provider";
import { composerId } from "./message-list";

const MAX_LENGTH = 4000;

export function Composer({
  channelId,
  channelName,
}: {
  channelId: string;
  channelName: string;
}) {
  const sendMessage = useChat((state) => state.sendMessage);
  const setTyping = useChat((state) => state.setTyping);
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const empty = text.trim().length === 0;

  // Sending never blocks the composer: the message shows up at once, and
  // the field is ready for the next one.
  function send() {
    if (empty) return;
    void sendMessage(channelId, text.trim());
    setText("");
    field.current?.focus();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="px-4 pb-4 tablet:px-6 desktop:px-8"
    >
      <div className="flex items-end gap-2 rounded-lg border border-rule-control bg-ground p-1.5 transition-colors duration-(--motion) ease-out focus-within:border-club-ink">
        <textarea
          ref={field}
          id={composerId(channelId)}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setTyping(channelId, event.target.value.trim().length > 0);
          }}
          onBlur={() => setTyping(channelId, false)}
          onKeyDown={(event) => {
            // Enter sends, Shift+Enter adds a line. Not while an input
            // method is still composing a character.
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              send();
            }
          }}
          rows={1}
          maxLength={MAX_LENGTH}
          aria-label={`Message #${channelName}`}
          placeholder={`Message #${channelName}`}
          // Grows with its content up to a limit, then scrolls.
          className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2.5 py-2.5 text-base text-ink outline-none placeholder:text-ink-3 tablet:min-h-9 tablet:py-1.5"
        />
        <button
          type="submit"
          aria-label="Send message"
          aria-disabled={empty}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-club text-on-club outline-offset-2 outline-club-ink transition-colors duration-(--motion) ease-out hover:bg-club-active focus-visible:outline-2 aria-disabled:opacity-50 tablet:h-9 tablet:w-9"
        >
          <SendHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
