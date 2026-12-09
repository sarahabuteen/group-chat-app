"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Avatar } from "./avatar";
import { ChannelForm } from "./channel-form";
import { useBasePath, useChat } from "./chat-provider";
import { PresenceMark } from "./presence";
import { ConfirmButton } from "./confirm-dialog";
import { SubpageHeader } from "./subpage-header";

// A channel's own page: what it's called, who's in it, adding people, and
// the ways out. What's offered follows who's asking (Core #3): members
// edit and add people, and the creator (or the club's owner, if they're in
// it) can delete it.
export function ChannelDetails({
  params,
}: {
  params: Promise<{ clubId: string; channelId: string }>;
}) {
  const { clubId, channelId } = use(params);
  const router = useRouter();
  const basePath = useBasePath();
  const channel = useChat((state) =>
    state.channels.find((c) => c.id === channelId && c.clubId === clubId),
  );
  const club = useChat((state) => state.clubs.find((c) => c.id === clubId));
  const profiles = useChat((state) => state.profiles);
  const presence = useChat((state) => state.presence);
  const myId = useChat((state) => state.me?.id);
  const updateChannel = useChat((state) => state.updateChannel);
  const joinChannel = useChat((state) => state.joinChannel);
  const leaveChannel = useChat((state) => state.leaveChannel);
  const deleteChannel = useChat((state) => state.deleteChannel);
  const [saved, setSaved] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinFailed, setJoinFailed] = useState(false);
  const clubHref = `${basePath}/${clubId}`;

  // A DM has no page of its own: there's nothing about it to change.
  if (!channel || channel.isDm || !club)
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-base text-ink">
          This channel doesn&apos;t exist, or you&apos;re not in it.
        </p>
        <Link
          href={clubHref}
          className="font-semibold text-club-ink underline underline-offset-2"
        >
          Back to channels
        </Link>
      </main>
    );

  const members = channel.memberIds
    .map((id) => profiles[id])
    .filter((profile) => profile !== undefined)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
  const count = channel.memberIds.length;
  const canDelete =
    channel.creatorId === myId || (club.ownerId === myId && channel.isMember);
  const name = `${channel.isPrivate ? "" : "#"}${channel.name}`;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <SubpageHeader
        title={`About ${name}`}
        backHref={`${clubHref}/${channelId}`}
        backLabel={`Back to ${channel.name}`}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 tablet:px-6 desktop:px-8">
        <div className="flex max-w-lg flex-col gap-10">
          {channel.isMember ? (
            <section className="flex flex-col gap-4">
              <h2 className="text-base-strong text-ink">Name and topic</h2>
              <ChannelForm
                // A fresh form if someone else's edit arrives.
                key={`${channel.name}|${channel.topic}`}
                initial={{
                  name: channel.name,
                  topic: channel.topic ?? "",
                  isPrivate: channel.isPrivate,
                }}
                submitLabel="Save changes"
                pendingLabel="Saving…"
                onSubmit={async ({ name, topic }) => {
                  setSaved(false);
                  await updateChannel(channel.id, { name, topic });
                  setSaved(true);
                }}
              />
              <p role="status" className="text-sm text-ink-2">
                {saved && "Saved."}
              </p>
            </section>
          ) : (
            <section className="flex flex-col items-start gap-3">
              <h2 className="text-base-strong text-ink">
                You&apos;re not in this channel
              </h2>
              <p className="text-sm text-ink-2">
                {channel.topic ??
                  "It's public: anyone in the club can read it and join."}
              </p>
              <Button
                type="button"
                disabled={joining}
                onClick={async () => {
                  setJoining(true);
                  setJoinFailed(false);
                  try {
                    await joinChannel(channel.id);
                  } catch {
                    setJoinFailed(true);
                  } finally {
                    setJoining(false);
                  }
                }}
              >
                {joining ? "Joining…" : "Join channel"}
              </Button>
              <p role="alert" className="text-sm text-danger">
                {joinFailed &&
                  "Couldn't join. Check your connection and try again."}
              </p>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="text-base-strong text-ink">
              {count} {count === 1 ? "member" : "members"}
            </h2>
            <ul className="flex flex-col gap-2">
              {members.map((member) => (
                <li key={member.id} className="flex items-center gap-3">
                  <span className="relative shrink-0">
                    <Avatar
                      seed={member.avatarSeed}
                      url={member.avatarUrl}
                      className="h-8 w-8"
                    />
                    <PresenceMark
                      presence={presence[member.id] ?? "offline"}
                      on="ground"
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-base text-ink">
                    {member.displayName}
                    {member.id === myId && (
                      <span className="text-ink-2"> (you)</span>
                    )}
                  </span>
                  <span className="shrink-0 text-sm text-ink-2 capitalize">
                    {presence[member.id] ?? "offline"}
                  </span>
                </li>
              ))}
            </ul>
            {channel.isMember && (
              <AddPeople
                // Empties itself once the person picked is in.
                key={count}
                channelId={channel.id}
                candidates={club.memberIds
                  .filter((id) => !channel.memberIds.includes(id))
                  .map((id) => profiles[id])
                  .filter((profile) => profile !== undefined)
                  .sort((a, b) => a.displayName.localeCompare(b.displayName))}
                isPrivate={channel.isPrivate}
              />
            )}
          </section>

          {channel.isMember && (
            <section className="flex flex-col items-start gap-3">
              <h2 className="text-base-strong text-ink">Leave this channel</h2>
              <p className="text-sm text-ink-2">
                {channel.isPrivate
                  ? count === 1
                    ? "You're the only one here, so leaving deletes the channel and its messages."
                    : "It's private: once you leave, you can't see it or come back unless someone in it adds you."
                  : "You can join again whenever you like from Browse channels."}
              </p>
              <ConfirmButton
                label="Leave channel…"
                title={`Leave ${name}?`}
                confirmLabel="Leave channel"
                pendingLabel="Leaving…"
                onConfirm={async () => {
                  await leaveChannel(channel.id);
                  router.replace(clubHref);
                }}
              >
                {channel.isPrivate
                  ? count === 1
                    ? "Nobody else is in it, so the channel and its messages will be deleted. This can't be undone."
                    : "You won't be able to see it, or its messages, unless someone adds you again."
                  : "It leaves your list. Your messages stay."}
              </ConfirmButton>
            </section>
          )}

          {canDelete && (
            <section className="flex flex-col items-start gap-3">
              <h2 className="text-base-strong text-ink">Delete this channel</h2>
              <p className="text-sm text-ink-2">
                Deleting it removes every message in it, for everyone.
              </p>
              <ConfirmButton
                label="Delete channel…"
                title={`Delete ${name}?`}
                confirmLabel="Delete channel"
                pendingLabel="Deleting…"
                onConfirm={async () => {
                  await deleteChannel(channel.id);
                  router.replace(clubHref);
                }}
              >
                The channel and all its messages will be gone for{" "}
                {count === 1 ? "its 1 member" : `all ${count} members`}. This
                can&apos;t be undone.
              </ConfirmButton>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

// Adds someone from the club. For a private channel this is the only way
// in, and it shows them everything said there so far.
function AddPeople({
  channelId,
  candidates,
  isPrivate,
}: {
  channelId: string;
  candidates: { id: string; displayName: string }[];
  isPrivate: boolean;
}) {
  const addChannelMember = useChat((state) => state.addChannelMember);
  const [picked, setPicked] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const selectId = useId();

  if (candidates.length === 0)
    return <p className="text-sm text-ink-2">Everyone in the club is here.</p>;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!picked || pending) return;
    setPending(true);
    setFailed(false);
    try {
      await addChannelMember(channelId, picked);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-2">
      <label htmlFor={selectId} className="text-sm-strong text-ink">
        Add someone from the club
      </label>
      <div className="flex gap-2">
        <select
          id={selectId}
          value={picked}
          onChange={(event) => setPicked(event.target.value)}
          aria-describedby={isPrivate ? `${selectId}-hint` : undefined}
          className="h-11 min-w-0 flex-1 rounded-sm border border-rule-control bg-ground px-3 text-base text-ink outline-offset-2 outline-club-ink focus-visible:border-club-ink focus-visible:outline-2 tablet:h-9"
        >
          <option value="">Choose a person…</option>
          {candidates.map((person) => (
            <option key={person.id} value={person.id}>
              {person.displayName}
            </option>
          ))}
        </select>
        <Button type="submit" variant="secondary" disabled={!picked || pending}>
          {pending ? "Adding…" : "Add"}
        </Button>
      </div>
      {isPrivate && (
        <p id={`${selectId}-hint`} className="text-xs text-ink-3">
          They&apos;ll be able to read everything said here so far.
        </p>
      )}
      <p role="alert" className="text-sm text-danger">
        {failed && "Couldn't add them. Check your connection and try again."}
      </p>
    </form>
  );
}
