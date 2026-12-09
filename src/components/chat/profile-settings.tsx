"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { toAvatar } from "@/lib/chat/avatar-image";
import type { Profile } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useBasePath, useChat } from "./chat-provider";

const NAME_MAX = 60;

// Your profile: the name and face every club you're in sees.
export function ProfileSettings() {
  const basePath = useBasePath();
  const me = useChat((state) => state.me);
  const [saved, setSaved] = useState(false);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-8">
      <Link
        href={basePath}
        className="self-start text-sm font-semibold text-club-ink underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2"
      >
        Back to your clubs
      </Link>
      <h1 className="font-display text-display-lg text-ink">Your profile</h1>
      <p className="text-base text-ink-2">
        Your name and picture are the same in every club you&apos;re in.
      </p>
      {/* A fresh form once a save (here or on another device) lands. */}
      {me && (
        <ProfileForm
          key={`${me.displayName}|${me.avatarUrl}`}
          me={me}
          onSaving={() => setSaved(false)}
          onSaved={() => setSaved(true)}
        />
      )}
      <p role="status" className="text-sm text-ink-2">
        {saved && "Saved."}
      </p>
    </main>
  );
}

function ProfileForm({
  me,
  onSaving,
  onSaved,
}: {
  me: Profile;
  onSaving(): void;
  onSaved(): void;
}) {
  const updateProfile = useChat((state) => state.updateProfile);
  const [name, setName] = useState(me.displayName);
  // A new picture, null for the generated one, or undefined for no change.
  const [picture, setPicture] = useState<Blob | null>();
  const [nameError, setNameError] = useState<string>();
  const [pictureError, setPictureError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const fileId = useId();

  const preview = useMemo(
    () => (picture ? URL.createObjectURL(picture) : null),
    [picture],
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const shown = picture === undefined ? me.avatarUrl : preview;

  async function choose(file: File | undefined) {
    if (!file) return;
    setPictureError(undefined);
    try {
      setPicture(await toAvatar(file));
    } catch {
      setPictureError(
        "That file isn't a picture we can read. Try a JPEG or PNG.",
      );
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const displayName = name.trim();
    setNameError(
      displayName ? undefined : "Enter the name your clubs will see.",
    );
    if (!displayName || pending) return;

    setPending(true);
    setFailed(false);
    onSaving();
    try {
      // If anything changed, the profile does, and this form starts afresh.
      await updateProfile({ displayName, avatar: picture });
      onSaved();
      setPending(false);
    } catch {
      setFailed(true);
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

      <div className="flex flex-col gap-2">
        <p className="text-sm-strong text-ink">Picture</p>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar seed={me.avatarSeed} url={shown} className="h-20 w-20" />
          <div className="flex flex-wrap gap-2">
            {/* The input is the control; the label is how it looks. */}
            <label
              htmlFor={fileId}
              className={`${buttonClass("secondary")} cursor-pointer has-focus-visible:outline-2`}
            >
              Upload a picture
              <input
                id={fileId}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-describedby={`${fileId}-hint`}
                onChange={(event) => {
                  void choose(event.target.files?.[0]);
                  // So picking the same file again still counts.
                  event.target.value = "";
                }}
              />
            </label>
            {shown && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setPictureError(undefined);
                  setPicture(null);
                }}
              >
                Use the drawn one
              </Button>
            )}
          </div>
        </div>
        <p id={`${fileId}-hint`} className="text-xs text-ink-3">
          It&apos;s cropped to a square and shrunk before it&apos;s uploaded.
          Without one, you get a drawing that&apos;s yours alone.
        </p>
        <p role="alert" className="text-sm text-danger">
          {pictureError}
        </p>
      </div>

      <TextField
        label="Name"
        name="displayName"
        autoComplete="name"
        maxLength={NAME_MAX}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={nameError}
        hint="What your clubs see."
      />

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
