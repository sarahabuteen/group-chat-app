"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useId, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { ClubForm } from "./club-form";
import { useBasePath, useChat } from "./chat-provider";
import { ConfirmButton } from "./confirm-dialog";

// A club's own page: its invite link for everyone, its details for the
// owner, and the way out.
export function ClubSettings({
  params,
}: {
  params: Promise<{ clubId: string }>;
}) {
  const { clubId } = use(params);
  const router = useRouter();
  const basePath = useBasePath();
  const club = useChat((state) => state.clubs.find((c) => c.id === clubId));
  const myId = useChat((state) => state.me?.id);
  const updateClub = useChat((state) => state.updateClub);
  const leaveClub = useChat((state) => state.leaveClub);
  const deleteClub = useChat((state) => state.deleteClub);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const linkId = useId();

  // The shell around this page says so when the club isn't there.
  if (!club) return null;
  const owner = club.ownerId === myId;
  const link = `${window.location.origin}${basePath}/join/${club.inviteCode}`;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <header className="flex min-h-14 shrink-0 items-center gap-2 bg-club px-2 text-on-club tablet:min-h-0 tablet:border-b tablet:border-rule tablet:bg-ground tablet:px-6 tablet:py-4 tablet:text-ink desktop:px-8">
        <Link
          href={`${basePath}/${clubId}`}
          aria-label="Back to channels"
          className="flex h-11 w-11 items-center justify-center rounded-sm outline-offset-2 outline-accent focus-visible:outline-2 tablet:hidden"
        >
          <ChevronLeft size={24} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <h1 className="truncate font-display text-[1.5rem] leading-[1.3] font-bold tablet:text-[1.875rem] desktop:text-display-lg">
          Club settings
        </h1>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 tablet:px-6 desktop:px-8">
        <div className="flex max-w-lg flex-col gap-10">
          <section className="flex flex-col gap-3">
            <h2 className="text-base-strong text-ink">Invite people</h2>
            <label htmlFor={linkId} className="text-sm text-ink-2">
              Anyone with this link can join {club.name} once they&apos;ve
              signed in.
            </label>
            <div className="flex gap-2">
              <input
                id={linkId}
                readOnly
                value={link}
                onFocus={(event) => event.currentTarget.select()}
                className="h-11 min-w-0 flex-1 rounded-sm border border-rule-control bg-ground px-3 text-sm text-ink outline-offset-2 outline-club-ink focus-visible:border-club-ink focus-visible:outline-2 tablet:h-9"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={async () => {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                }}
              >
                Copy link
              </Button>
            </div>
            <p role="status" className="text-sm text-ink-2">
              {copied && "Copied."}
            </p>
          </section>

          {owner && (
            <section className="flex flex-col gap-4">
              <h2 className="text-base-strong text-ink">Club details</h2>
              <ClubForm
                // A fresh form if someone else's edit arrives.
                key={`${club.name}|${club.description}|${club.crest}|${club.colors.pair}`}
                initial={{
                  name: club.name,
                  description: club.description,
                  crest: club.crest,
                  pair: club.colors.pair,
                }}
                colors={false}
                submitLabel="Save changes"
                pendingLabel="Saving…"
                onSubmit={async (draft) => {
                  setSaved(false);
                  await updateClub(club.id, draft);
                  setSaved(true);
                }}
              />
              <p role="status" className="text-sm text-ink-2">
                {saved && "Saved."}
              </p>
            </section>
          )}

          {owner && (
            <section className="flex flex-col items-start gap-3">
              <h2 className="text-base-strong text-ink">Theme</h2>
              <p className="text-sm text-ink-2">
                The club&apos;s two colors: one of the ready-made pairs, or any
                two of your own.
              </p>
              <Link
                href={`${basePath}/${clubId}/theme`}
                className={buttonClass("secondary")}
              >
                Edit theme
              </Link>
            </section>
          )}

          <section className="flex flex-col items-start gap-3">
            <h2 className="text-base-strong text-ink">
              {owner ? "Delete this club" : "Leave this club"}
            </h2>
            {owner ? (
              <>
                <p className="text-sm text-ink-2">
                  Deleting the club removes its channels and every message in
                  them, for everyone. As its owner you can&apos;t leave it.
                </p>
                <ConfirmButton
                  label="Delete club…"
                  title={`Delete ${club.name}?`}
                  confirmLabel="Delete club"
                  pendingLabel="Deleting…"
                  onConfirm={async () => {
                    await deleteClub(club.id);
                    router.replace(basePath);
                  }}
                >
                  Its channels and all their messages will be gone for all{" "}
                  {club.memberIds.length} members. This can&apos;t be undone.
                </ConfirmButton>
              </>
            ) : (
              <>
                <p className="text-sm text-ink-2">
                  You&apos;ll lose access to everything in it. You can come back
                  with an invite link.
                </p>
                <ConfirmButton
                  label="Leave club…"
                  title={`Leave ${club.name}?`}
                  confirmLabel="Leave club"
                  pendingLabel="Leaving…"
                  onConfirm={async () => {
                    await leaveClub(club.id);
                    router.replace(basePath);
                  }}
                >
                  You won&apos;t see its channels or messages any more. Your own
                  messages stay.
                </ConfirmButton>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
