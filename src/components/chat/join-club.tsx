"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState, type CSSProperties } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import type { Invite } from "@/lib/chat/types";
import { useBasePath, useChat } from "./chat-provider";
import { Crest } from "./crest";

// Where an invite link lands: the club, and a button to join it.
export function JoinClub({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const basePath = useBasePath();
  const loadInvite = useChat((state) => state.loadInvite);
  const joinClub = useChat((state) => state.joinClub);
  // Undefined while loading; null when the link leads nowhere.
  const [invite, setInvite] = useState<Invite | null>();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    loadInvite(code).then(
      (found) => current && setInvite(found),
      () => current && setInvite(null),
    );
    return () => {
      current = false;
    };
  }, [code, loadInvite]);

  async function join() {
    setPending(true);
    setFailed(false);
    try {
      const id = await joinClub(code);
      router.replace(`${basePath}/${id}`);
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-8">
      {invite === undefined ? (
        <p className="text-center text-base text-ink-2">Finding the club…</p>
      ) : invite === null ? (
        <>
          <h1 className="font-display text-display-lg text-ink">
            This invite doesn&apos;t lead anywhere
          </h1>
          <p className="text-base text-ink-2">
            The link may be mistyped, or the club may be gone. Ask whoever sent
            it for a new one.
          </p>
          <Link href={basePath} className={`${buttonClass()} self-start`}>
            Back to your clubs
          </Link>
        </>
      ) : (
        <>
          <h1 className="font-display text-display-lg text-ink">
            You&apos;re invited
          </h1>
          <div
            data-club={invite.club.colors.pair}
            style={
              {
                "--club": invite.club.colors.club,
                "--accent": invite.club.colors.accent,
              } as CSSProperties
            }
            className="flex items-center gap-3 rounded-lg bg-club p-4 text-on-club-muted"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-accent text-club">
              <Crest crest={invite.club.crest} size={26} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-display-md text-on-club">
                {invite.club.name}
              </h2>
              <p className="text-sm">
                {invite.members} {invite.members === 1 ? "member" : "members"}
              </p>
            </div>
          </div>
          {invite.club.description && (
            <p className="text-base text-ink-2">{invite.club.description}</p>
          )}
          <div role="alert">
            {failed && (
              <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">
                We couldn&apos;t add you. Check your connection and try again.
              </p>
            )}
          </div>
          {invite.joined ? (
            <>
              <p className="text-base text-ink">You&apos;re already in.</p>
              <Link
                href={`${basePath}/${invite.club.id}`}
                className={`${buttonClass()} self-start`}
              >
                Open {invite.club.name}
              </Link>
            </>
          ) : (
            <Button onClick={join} disabled={pending} className="self-start">
              {pending ? "Joining…" : `Join ${invite.club.name}`}
            </Button>
          )}
        </>
      )}
    </main>
  );
}
