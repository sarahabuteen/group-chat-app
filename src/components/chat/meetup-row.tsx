"use client";

import { Check } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import {
  instantToFields,
  meetupWhen,
  zonedToInstant,
} from "@/lib/chat/meetup-time";
import type { Channel, Meetup, MeetupDraft } from "@/lib/chat/types";
import { Avatar } from "./avatar";
import { useChat } from "./chat-provider";
import { Sheet } from "./sheet";
import { useNow } from "./use-now";

const FACES = 3;
const REASON_MAX = 200;
const UNIQUE_VIOLATION = "23505";

type View = "details" | "plan" | "edit" | "cancel";

const cell =
  "border-l border-dotted border-rule-strong pl-3 first:border-0 first:pl-0";
const display =
  "font-display text-display-sm uppercase @max-[820px]:text-[1rem] @max-[420px]:text-[0.9375rem]";

// The channel's next meet-up, pinned above the conversation like a line on
// a club's fixture board: day, date, time and the club's measure, then the
// title, who's going and the RSVP. Its states change cells in place, so the
// row never gets longer.
export function MeetupRow({ channel }: { channel: Channel }) {
  const meetup = useChat((state) => state.meetups[channel.id]);
  const profiles = useChat((state) => state.profiles);
  const myId = useChat((state) => state.me?.id);
  const ownerId = useChat(
    (state) => state.clubs.find((c) => c.id === channel.clubId)?.ownerId,
  );
  const toggleRsvp = useChat((state) => state.toggleRsvp);
  const now = useNow();
  const [view, setView] = useState<View | null>(null);
  const [failed, setFailed] = useState(false);

  const when = meetup
    ? meetupWhen(meetup.startsAt, meetup.timeZone, now)
    : null;
  const canceled = Boolean(meetup?.canceledReason);
  const went = when?.state === "went";
  const live = Boolean(meetup) && !canceled && !went;
  const going = meetup?.goingIds.includes(myId ?? "") ?? false;
  const count = meetup?.goingIds.length ?? 0;
  const canManage =
    live && Boolean(myId) && [meetup?.organizerId, ownerId].includes(myId);

  function rsvp() {
    setFailed(false);
    toggleRsvp(channel.id).catch(() => setFailed(true));
  }

  const planNext = channel.isMember && (
    <Button
      type="button"
      variant="secondary"
      onClick={() => setView("plan")}
      className="order-2 ml-auto shrink-0 @[820px]:order-4"
    >
      {meetup ? "Plan the next one" : "Plan a meet-up"}
    </Button>
  );

  const sheet = (
    <Sheet
      open={view !== null}
      onClose={() => setView(null)}
      view={view ?? ""}
      title={
        view === "plan"
          ? "Plan a meet-up"
          : view === "edit"
            ? "Edit the meet-up"
            : view === "cancel"
              ? "Cancel the meet-up"
              : went
                ? "Last meet-up"
                : "Next meet-up"
      }
    >
      {view === "plan" && (
        <MeetupForm channelId={channel.id} onDone={() => setView(null)} />
      )}
      {view === "edit" && meetup && (
        <MeetupForm
          channelId={channel.id}
          meetup={meetup}
          onDone={() => setView("details")}
        />
      )}
      {view === "cancel" && meetup && (
        <CancelForm meetup={meetup} onDone={() => setView(null)} />
      )}
      {view === "details" && meetup && when && (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <p
            className={`font-display text-[1rem] leading-tight font-bold uppercase ${
              went || canceled ? "text-ink-3" : "text-club-ink"
            } ${canceled ? "line-through" : ""}`}
          >
            {when.day} · {when.state === "today" ? "" : `${when.date} · `}
            {when.time}
            {when.state === "today" && ` · ${when.date}`}
          </p>
          <p className="mt-1 text-lg text-ink">{meetup.title}</p>
          <p className="mt-1 text-sm text-ink-3">
            {meetup.place} · {meetup.measure}
            {meetup.organizerId && profiles[meetup.organizerId] && (
              <> · Organized by {profiles[meetup.organizerId].displayName}</>
            )}
          </p>
          {canceled && (
            <p className="mt-3 rounded-md bg-card p-3 text-sm text-ink">
              <span className="font-semibold">Canceled.</span>{" "}
              {meetup.canceledReason}
            </p>
          )}
          {live && channel.isMember && (
            <RsvpButton
              going={going}
              onClick={rsvp}
              className="mt-4 h-12 w-full tablet:h-11"
            />
          )}
          {!canceled && (
            <>
              <h3 className="mt-5 font-display text-display-xs text-ink-3 uppercase">
                {count} {went ? "went" : "going"}
              </h3>
              <ul className="mt-1">
                {/* You first, then everyone in the order they said so. */}
                {[...meetup.goingIds]
                  .sort((a, b) => Number(b === myId) - Number(a === myId))
                  .map((id) => (
                    <li
                      key={id}
                      className="flex items-center gap-2.5 py-1.5 text-sm text-ink"
                    >
                      <Avatar
                        seed={profiles[id]?.avatarSeed ?? id}
                        url={profiles[id]?.avatarUrl}
                        className="h-7 w-7"
                      />
                      {profiles[id]?.displayName ?? "A former member"}
                      {id === myId && <span className="text-ink-3">(you)</span>}
                    </li>
                  ))}
              </ul>
              {count === 0 && (
                <p className="text-sm text-ink-2">
                  {went ? "Nobody said they were going." : "Nobody yet."}
                </p>
              )}
            </>
          )}
          {canManage && (
            <div className="mt-4 flex gap-3 border-t border-rule pt-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setView("edit")}
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => setView("cancel")}
              >
                Cancel meet-up
              </Button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );

  if (!meetup || !when) {
    return (
      <section
        aria-label="Next meet-up"
        className="@container shrink-0 tablet:px-6 tablet:pt-3 desktop:px-8"
      >
        <div className="flex min-h-13 flex-wrap items-center gap-x-4 gap-y-2 border-b-[1.5px] border-rule-strong px-4 py-2 tablet:rounded-md tablet:border-[1.5px] tablet:px-4">
          <p className="min-w-0 flex-1 text-sm-strong text-ink-2">
            No meet-up planned.
            {channel.isMember && " Where's everyone meeting next?"}
          </p>
          {planNext}
        </div>
        {sheet}
      </section>
    );
  }

  const faces = meetup.goingIds.slice(0, FACES);
  const tone = went || canceled ? "text-ink-3" : "text-ink";
  const struck = canceled ? "line-through" : "";

  return (
    <section
      aria-label={went ? "Last meet-up" : "Next meet-up"}
      className="@container shrink-0 tablet:px-6 tablet:pt-3 desktop:px-8"
    >
      <div className="flex min-h-13 flex-wrap items-center gap-x-4 gap-y-1 bg-card px-4 py-2 tablet:rounded-md">
        {/* Read as one sentence; the cells are for the eye. */}
        <p className="sr-only">
          {canceled && "Canceled. "}
          {when.spoken}, {meetup.measure}, {meetup.title}, {meetup.place}.
          {canceled && ` ${meetup.canceledReason}`}
        </p>
        <div
          aria-hidden="true"
          className={`order-1 flex items-center gap-3 ${display} ${tone}`}
        >
          {when.state === "today" ? (
            <span className="flex h-[1.625rem] items-center rounded-xs bg-club px-2 text-on-club dark:border dark:border-club-ink">
              {when.day}
            </span>
          ) : (
            <span
              className={`${struck} ${went || canceled ? "" : "text-club-ink"}`}
            >
              {when.day}
            </span>
          )}
          {/* Wide enough that a countdown ticking doesn't move the cells
              after it. */}
          <span
            className={`${cell} ${struck} ${when.state === "today" ? "min-w-[5.5em]" : ""}`}
          >
            {when.date}
          </span>
          <span className={`${cell} ${struck}`}>{when.time}</span>
          <span className={`${cell} @max-[420px]:hidden`}>
            {meetup.measure}
          </span>
        </div>

        <div className="order-3 flex min-w-0 basis-full items-center gap-3 @[820px]:order-2 @[820px]:flex-1 @[820px]:basis-0">
          <p aria-hidden="true" className="min-w-0 flex-1 truncate text-sm">
            {canceled ? (
              <>
                <span className="font-semibold text-ink">Canceled.</span>{" "}
                <span className="text-ink-2">{meetup.canceledReason}</span>
              </>
            ) : (
              <>
                <span className="hidden text-ink-2 @max-[420px]:inline">
                  {meetup.measure} ·{" "}
                </span>
                <span className={`font-semibold ${tone}`}>{meetup.title}</span>
                <span className="hidden text-ink-2 @[820px]:inline">
                  {" "}
                  · {meetup.place}
                </span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => setView("details")}
            aria-label={
              canceled
                ? "Meet-up details"
                : `${count} ${went ? "went" : "going"}. See who, and the details`
            }
            className="flex h-11 shrink-0 items-center gap-2 rounded-sm px-1 outline-offset-1 outline-club-ink focus-visible:outline-2 tablet:h-9"
          >
            {canceled ? (
              <span className="text-sm-strong text-ink-2 underline underline-offset-2">
                Details
              </span>
            ) : (
              <>
                <span className="flex gap-0.5">
                  {faces.map((id) => (
                    <Avatar
                      key={id}
                      seed={profiles[id]?.avatarSeed ?? id}
                      url={profiles[id]?.avatarUrl}
                      className="h-6 w-6 rounded-xs"
                    />
                  ))}
                </span>
                <span
                  className={`min-w-[5ch] text-left font-display text-display-sm uppercase ${tone}`}
                >
                  {count} {went ? "went" : "going"}
                </span>
              </>
            )}
          </button>
        </div>

        {live
          ? channel.isMember && (
              <RsvpButton
                going={going}
                onClick={rsvp}
                className="order-2 ml-auto shrink-0 @[820px]:order-4"
              />
            )
          : planNext}
      </div>
      {/* Said aloud when it changes, wherever the change came from. */}
      <p role="status" className="sr-only">
        {failed
          ? "Couldn't save that. Check your connection and try again."
          : live && `${count} going.`}
      </p>
      {failed && (
        <p aria-hidden="true" className="px-4 pt-1 text-xs text-danger">
          Couldn&apos;t save that. Check your connection and try again.
        </p>
      )}
      {sheet}
    </section>
  );
}

// One toggle: filled with a tick when you're going, outlined when you're
// not. The label stays the same, so its pressed state says the rest.
function RsvpButton({
  going,
  onClick,
  className,
}: {
  going: boolean;
  onClick(): void;
  className: string;
}) {
  return (
    <Button
      type="button"
      variant={going ? "primary" : "secondary"}
      aria-pressed={going}
      onClick={onClick}
      className={`gap-1.5 dark:border-club-ink ${className}`}
    >
      {going && <Check size={16} strokeWidth={2.25} aria-hidden="true" />}
      I&apos;m going
    </Button>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children(id: string): ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <label htmlFor={id} className="text-sm-strong text-ink">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

const control =
  "h-11 w-full min-w-0 rounded-sm border border-rule-control bg-ground px-3 text-base text-ink outline-offset-2 outline-club-ink focus-visible:border-club-ink focus-visible:outline-2";

// Planning a meet-up and editing one share this form.
function MeetupForm({
  channelId,
  meetup,
  onDone,
}: {
  channelId: string;
  // The one being edited. Left out when planning.
  meetup?: Meetup;
  onDone(): void;
}) {
  const planMeetup = useChat((state) => state.planMeetup);
  const updateMeetup = useChat((state) => state.updateMeetup);
  const [zones] = useState(() => {
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const all =
      "supportedValuesOf" in Intl ? Intl.supportedValuesOf("timeZone") : [];
    return {
      mine,
      all: [...new Set([mine, meetup?.timeZone ?? mine, ...all])].sort(),
    };
  });
  const [draft, setDraft] = useState(() => ({
    title: meetup?.title ?? "",
    place: meetup?.place ?? "",
    measure: meetup?.measure ?? "",
    timeZone: meetup?.timeZone ?? zones.mine,
    ...(meetup
      ? instantToFields(meetup.startsAt, meetup.timeZone)
      : { date: "", time: "" }),
  }));
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const set = (change: Partial<typeof draft>) =>
    setDraft((now) => ({ ...now, ...change }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const { date, time, timeZone, ...rest } = draft;
    const startsAt = zonedToInstant(date, time, timeZone);
    if (Date.parse(startsAt) <= Date.now()) {
      setError("Pick a time that hasn't passed yet.");
      return;
    }
    const next: MeetupDraft = { ...rest, startsAt, timeZone };
    setPending(true);
    setError(undefined);
    try {
      if (meetup) await updateMeetup(meetup.id, next);
      else await planMeetup(channelId, next);
      onDone();
    } catch (reason) {
      setError(
        (reason as { code?: string })?.code === UNIQUE_VIOLATION
          ? "Someone just planned one for this channel. Close this to see it."
          : "That didn't work. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4"
    >
      <TextField
        label="What"
        hint="The route, the book, the film."
        required
        maxLength={80}
        data-autofocus
        value={draft.title}
        onChange={(event) => set({ title: event.target.value })}
      />
      <TextField
        label="Where"
        required
        maxLength={80}
        value={draft.place}
        onChange={(event) => set({ place: event.target.value })}
      />
      <TextField
        label="How far, how much, how long"
        hint="One measure: 8.2 km, Ch. 1-12, 147 min."
        required
        maxLength={24}
        value={draft.measure}
        onChange={(event) => set({ measure: event.target.value })}
      />
      <div className="flex gap-3">
        <Field label="Date">
          {(id) => (
            <input
              id={id}
              type="date"
              required
              value={draft.date}
              onChange={(event) => set({ date: event.target.value })}
              className={control}
            />
          )}
        </Field>
        <Field label="Starts at">
          {(id) => (
            <input
              id={id}
              type="time"
              required
              value={draft.time}
              onChange={(event) => set({ time: event.target.value })}
              className={control}
            />
          )}
        </Field>
      </div>
      <Field label="Time zone of the place">
        {(id) => (
          <select
            id={id}
            value={draft.timeZone}
            onChange={(event) => set({ timeZone: event.target.value })}
            className={control}
          >
            {zones.all.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div role="alert">
        {error && (
          <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      <Button type="submit" disabled={pending} className="shrink-0">
        {pending ? "Saving…" : meetup ? "Save changes" : "Plan it"}
      </Button>
    </form>
  );
}

function CancelForm({ meetup, onDone }: { meetup: Meetup; onDone(): void }) {
  const cancelMeetup = useChat((state) => state.cancelMeetup);
  const [reason, setReason] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setFailed(false);
    try {
      await cancelMeetup(meetup.id, reason.trim());
      onDone();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4"
    >
      <p className="text-sm text-ink-2">
        “{meetup.title}” stays at the top of the channel, marked as canceled
        with your reason, until someone plans the next one.
      </p>
      <TextField
        label="Why it's off"
        required
        maxLength={REASON_MAX}
        data-autofocus
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <div role="alert">
        {failed && (
          <p className="rounded-md bg-danger-tint p-3 text-sm text-danger">
            That didn&apos;t work. Check your connection and try again.
          </p>
        )}
      </div>
      <Button
        type="submit"
        variant="danger"
        disabled={pending || !reason.trim()}
        className="shrink-0"
      >
        {pending ? "Canceling…" : "Cancel the meet-up"}
      </Button>
    </form>
  );
}
