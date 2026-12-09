"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClubForm } from "./club-form";
import { useBasePath, useChat } from "./chat-provider";

export function NewClub() {
  const router = useRouter();
  const basePath = useBasePath();
  const createClub = useChat((state) => state.createClub);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-8">
      <Link
        href={basePath}
        className="self-start text-sm font-semibold text-club-ink underline underline-offset-2 outline-offset-2 outline-club-ink focus-visible:outline-2"
      >
        Back to your clubs
      </Link>
      <h1 className="font-display text-display-lg text-ink">Start a club</h1>
      <p className="text-base text-ink-2">
        It starts with one channel, #general. You can invite people as soon as
        it exists.
      </p>
      <ClubForm
        initial={{ name: "", description: "", crest: "run", pair: "towpath" }}
        submitLabel="Start the club"
        pendingLabel="Starting…"
        onSubmit={async (draft) => {
          const id = await createClub(draft);
          router.replace(`${basePath}/${id}`);
        }}
      />
    </main>
  );
}
