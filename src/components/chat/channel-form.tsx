"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import {
  CHANNEL_NAME_MAX,
  isNameTaken,
  toChannelName,
  TOPIC_MAX,
} from "@/lib/chat/channels";
import type { ChannelDraft } from "@/lib/chat/types";

// Creating a channel and editing one share this form. Whether a channel is
// private is decided when it's made, so editing doesn't offer it.
export function ChannelForm({
  initial,
  choosePrivacy = false,
  submitLabel,
  pendingLabel,
  onSubmit,
}: {
  initial: ChannelDraft;
  choosePrivacy?: boolean;
  submitLabel: string;
  pendingLabel: string;
  // Rejects if the change couldn't be made.
  onSubmit(draft: ChannelDraft): Promise<void>;
}) {
  const [draft, setDraft] = useState(initial);
  const [nameError, setNameError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const privateId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    // A name can't end up as nothing but hyphens.
    const name = draft.name.replace(/-+$/, "");
    setNameError(name ? undefined : "Give the channel a name.");
    if (!name || pending) return;

    setPending(true);
    setFailed(false);
    try {
      await onSubmit({ ...draft, name, topic: draft.topic.trim() });
    } catch (error) {
      if (isNameTaken(error))
        setNameError(`This club already has a channel called #${name}.`);
      else setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {/* Always in the page, so a screen reader hears what arrives in it. */}
      <div role="alert">
        {failed && (
          <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">
            That didn&apos;t save. Check your connection and try again.
          </p>
        )}
      </div>

      <TextField
        label="Name"
        name="name"
        maxLength={CHANNEL_NAME_MAX}
        required
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        hint="Lowercase letters, numbers and hyphens."
        value={draft.name}
        onChange={(event) =>
          setDraft({ ...draft, name: toChannelName(event.target.value) })
        }
        error={nameError}
      />

      <TextField
        label="Topic (optional)"
        name="topic"
        maxLength={TOPIC_MAX}
        autoComplete="off"
        hint="What it's for, in a line."
        value={draft.topic}
        onChange={(event) => setDraft({ ...draft, topic: event.target.value })}
      />

      {choosePrivacy && (
        <div className="flex items-start gap-3">
          <input
            id={privateId}
            type="checkbox"
            checked={draft.isPrivate}
            onChange={(event) =>
              setDraft({ ...draft, isPrivate: event.target.checked })
            }
            aria-describedby={`${privateId}-hint`}
            className="mt-0.5 h-5 w-5 shrink-0 accent-club-ink outline-offset-2 outline-club-ink focus-visible:outline-2"
          />
          <div className="flex flex-col gap-1">
            <label htmlFor={privateId} className="text-sm-strong text-ink">
              Make it private
            </label>
            <p id={`${privateId}-hint`} className="text-sm text-ink-2">
              Only the people added to it can see it or know it exists. This
              can&apos;t be changed later.
            </p>
          </div>
        </div>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}
