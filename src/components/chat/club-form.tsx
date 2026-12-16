"use client";

import { Check } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { CRESTS, DESCRIPTION_MAX, NAME_MAX, PAIRS } from "@/lib/chat/clubs";
import type { ClubDraft } from "@/lib/chat/types";
import { Crest } from "./crest";

// Creating a club and editing one are the same form: a name, a short
// description, a crest and one of the curated color pairs.
export function ClubForm({
  initial,
  submitLabel,
  pendingLabel,
  onSubmit,
  // Off when editing: an existing club's colors have a page of their own.
  colors = true,
}: {
  initial: ClubDraft;
  colors?: boolean;
  submitLabel: string;
  pendingLabel: string;
  // Rejects if the change couldn't be made.
  onSubmit(draft: ClubDraft): Promise<void>;
}) {
  const [draft, setDraft] = useState(initial);
  const [nameError, setNameError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const descriptionId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const name = draft.name.trim();
    setNameError(name ? undefined : "Give the club a name.");
    if (!name || pending) return;

    setPending(true);
    setFailed(false);
    try {
      await onSubmit({ ...draft, name, description: draft.description.trim() });
    } catch {
      setFailed(true);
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
        maxLength={NAME_MAX}
        required
        autoComplete="off"
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        error={nameError}
      />

      <div className="flex flex-col gap-2">
        <label htmlFor={descriptionId} className="text-sm-strong text-ink">
          Description
        </label>
        <textarea
          id={descriptionId}
          name="description"
          rows={2}
          maxLength={DESCRIPTION_MAX}
          value={draft.description}
          onChange={(event) =>
            setDraft({ ...draft, description: event.target.value })
          }
          aria-describedby={`${descriptionId}-hint`}
          className="resize-none rounded-sm border border-rule-control bg-ground px-3 py-2 text-base text-ink outline-offset-2 outline-club-ink focus-visible:border-club-ink focus-visible:outline-2"
        />
        <p id={`${descriptionId}-hint`} className="text-xs text-ink-3">
          One line on what the club does. Optional.
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm-strong text-ink">Crest</legend>
        <div className="grid grid-cols-6 gap-2">
          {CRESTS.map((crest) => (
            <label key={crest.id} title={crest.name} className="relative">
              <input
                type="radio"
                name="crest"
                value={crest.id}
                checked={draft.crest === crest.id}
                onChange={() => setDraft({ ...draft, crest: crest.id })}
                className="peer sr-only"
              />
              <span
                data-club={colors ? draft.pair : undefined}
                className="flex aspect-square cursor-pointer items-center justify-center rounded-md border border-rule-strong bg-ground text-ink-2 outline-offset-2 outline-club-ink peer-checked:border-club peer-checked:bg-club peer-checked:text-accent peer-focus-visible:outline-2"
              >
                <Crest crest={crest.id} size={22} />
              </span>
              <span className="sr-only">{crest.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {colors && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm-strong text-ink">Colors</legend>
          <div className="grid grid-cols-2 gap-2 tablet:grid-cols-4">
            {PAIRS.map((pair) => (
              <label key={pair.id} className="relative">
                <input
                  type="radio"
                  name="pair"
                  value={pair.id}
                  checked={draft.pair === pair.id}
                  onChange={() => setDraft({ ...draft, pair: pair.id })}
                  className="peer sr-only"
                />
                {/* Each swatch is a small piece of the club it would make. */}
                <span
                  data-club={pair.id}
                  className="flex h-11 cursor-pointer items-center gap-2 rounded-md bg-club px-2.5 text-sm-strong text-on-club outline-offset-2 outline-club-ink peer-focus-visible:outline-2"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs bg-accent text-club">
                    {draft.pair === pair.id ? (
                      <Check size={16} strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                      <Crest crest={draft.crest} size={14} />
                    )}
                  </span>
                  <span className="truncate">{pair.name}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="text-xs text-ink-3">
            You can pick any two colors once the club exists.
          </p>
        </fieldset>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}
