import {
  CalendarClock,
  Lock,
  MessagesSquare,
  Search,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Crest } from "@/components/chat/crest";
import { buttonClass } from "@/components/ui/button";
import { UsualsMark } from "@/components/usuals-mark";

// The landing page. It's all on the server, and the picture of the app is
// drawn in HTML: nothing to download before the first screen is there.

// The same four clubs a guest walks into, each in its own colors.
const CLUBS = [
  {
    pair: "towpath",
    crest: "run",
    kind: "Run clubs",
    name: "Lockside Runners",
    next: "Thursday run, tonight at 19:00",
  },
  {
    pair: "slate",
    crest: "game",
    kind: "Gaming crews",
    name: "The Couch Co-op",
    next: "Squad night, tomorrow at 21:00",
  },
  {
    pair: "oxblood",
    crest: "book",
    kind: "Book clubs",
    name: "The Late Returns",
    next: "Chapters 1 to 12, in three weeks",
  },
  {
    pair: "petrol",
    crest: "film",
    kind: "Film clubs",
    name: "Back Row",
    next: "Friday film, next week",
  },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: CalendarClock,
    title: "The next meet-up, always on top",
    text: "Every channel shows when you next meet, where, and who's going. One tap says you're in.",
  },
  {
    icon: MessagesSquare,
    title: "Chat that keeps up",
    text: "Messages land as they're sent. See who's around and who's typing, react, and take a tangent into a thread.",
  },
  {
    icon: Lock,
    title: "Private where it should be",
    text: "The committee gets a channel only its members can see, and anyone can message anyone directly.",
  },
  {
    icon: Search,
    title: "Find it again",
    text: "Search every message you can see, share photos of the day, and see what a link is before you open it.",
  },
];

const guestButton = `${buttonClass("primary")} h-12 px-5 tablet:h-11`;
const signUpButton = `${buttonClass("secondary")} h-12 px-5 tablet:h-11`;

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-ground text-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 tablet:px-8">
        <span className="flex items-baseline gap-[0.3125rem] font-display text-display-lg">
          <UsualsMark aria-hidden="true" className="h-[0.9em] w-[0.9em]" />
          usuals
        </span>
        <nav aria-label="Account" className="flex items-center gap-1">
          <Link
            href="/sign-in"
            className="flex h-11 items-center rounded-sm px-3 text-sm-strong outline-offset-2 outline-club-ink hover:underline focus-visible:outline-2"
          >
            Sign in
          </Link>
          <Link href="/sign-up" className={buttonClass("secondary")}>
            Sign up
          </Link>
        </nav>
      </header>

      <main className="flex flex-col">
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-8 pb-14 tablet:px-8 tablet:pt-14 tablet:pb-20 desktop:grid-cols-[1fr_minmax(0,30rem)] desktop:gap-14">
          <div className="flex flex-col items-start gap-5">
            <p className="rounded-xs border border-rule-strong px-2 py-1.5 font-display text-display-xs uppercase">
              Group chat for clubs
            </p>
            <h1 className="font-display text-display-xl text-balance tablet:text-display-2xl">
              Where your club talks between meet-ups.
            </h1>
            <p className="max-w-[34rem] text-lg font-regular text-ink-2">
              Run clubs, book clubs, gaming crews, film nights. Usuals is built
              around the thing a club does, which is meet: every channel knows
              what&apos;s next and who&apos;s coming.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href="/guest" className={guestButton}>
                Try as guest
              </Link>
              <Link href="/sign-up" className={signUpButton}>
                Sign up
              </Link>
            </div>
            <p className="text-sm text-ink-2">
              No account needed to look around a live club. Nothing a guest does
              is saved.
            </p>
          </div>
          <ChannelPicture />
        </section>

        <section
          aria-labelledby="clubs-heading"
          className="border-t border-rule bg-card"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12 tablet:px-8 tablet:py-16">
            <h2
              id="clubs-heading"
              className="font-display text-display-lg text-balance"
            >
              Every club in its own colors
            </h2>
            <ul className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-4">
              {CLUBS.map((club) => (
                <li
                  key={club.pair}
                  data-club={club.pair}
                  className="flex flex-col gap-4 rounded-lg bg-club p-4 text-on-club"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-accent text-club">
                    <Crest crest={club.crest} size={22} />
                  </span>
                  <p className="flex flex-col gap-1">
                    <span className="font-display text-display-xs text-on-club-muted uppercase">
                      {club.kind}
                    </span>
                    <span className="font-display text-display-md">
                      {club.name}
                    </span>
                  </p>
                  <p className="mt-auto text-sm text-on-club-muted">
                    {club.next}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 tablet:px-8 tablet:py-16"
        >
          <h2
            id="features-heading"
            className="font-display text-display-lg text-balance"
          >
            What your club gets
          </h2>
          <ul className="grid gap-x-10 gap-y-8 tablet:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-card text-ink">
                  <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-base-strong">{title}</h3>
                  <p className="text-base text-ink-2">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="start-heading"
          className="bg-shell text-shell-text"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-4 py-12 tablet:px-8 tablet:py-16">
            <h2
              id="start-heading"
              className="font-display text-display-lg text-balance text-white"
            >
              See a club that&apos;s already talking.
            </h2>
            <p className="max-w-[34rem] text-base">
              The guest club is live: people come online, messages land, and the
              run starts in 45 minutes. Post, react and reply as much as you
              like.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/guest"
                className="inline-flex h-12 items-center justify-center rounded-sm bg-white px-5 text-sm-strong text-shell outline-offset-2 outline-white transition-colors duration-(--motion) ease-out hover:bg-shell-text focus-visible:outline-2 tablet:h-11"
              >
                Try as guest
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex h-12 items-center justify-center rounded-sm border border-shell-muted px-5 text-sm-strong text-white outline-offset-2 outline-white transition-colors duration-(--motion) ease-out hover:border-white focus-visible:outline-2 tablet:h-11"
              >
                Sign up
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-shell text-shell-muted">
        <p className="mx-auto w-full max-w-6xl border-t border-shell-line px-4 py-6 text-sm tablet:px-8">
          Usuals is a Frontend Mentor product challenge build.
        </p>
      </footer>
    </div>
  );
}

const PEOPLE = [
  {
    initials: "BO",
    name: "Becky O'Hara",
    time: "18:07",
    text: "Lit as far as Lock 14, then it's head torches. Bring yours.",
    reaction: ["🙏", "4"],
  },
  {
    initials: "GP",
    name: "Gareth Pryce",
    time: "18:16",
    text: "Head torch charged. See you at the bridge.",
  },
  {
    initials: "NC",
    name: "Nell Cartwright",
    time: "18:17",
    text: "Count me in. First one back since my knee.",
    reaction: ["👏", "6"],
  },
];

// A run club's channel, drawn rather than photographed: the meet-up on
// top and the talk under it. It's a picture, so it's one image to a
// screen reader, and nothing in it can be focused.
function ChannelPicture() {
  return (
    <div
      role="img"
      aria-label="A run club's channel in Usuals. Tonight's run is pinned to the top with its time, distance and 11 people going, and members are chatting underneath."
      data-club="towpath"
      className="w-full overflow-hidden rounded-lg bg-ground shadow-lg ring-1 ring-rule select-none"
    >
      <div aria-hidden="true">
        <div className="flex items-center gap-3 bg-club px-4 py-3 text-on-club">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-club">
            <Crest crest="run" size={20} />
          </span>
          <p className="flex min-w-0 flex-col gap-1">
            <span className="truncate font-display text-display-md">
              Lockside Runners
            </span>
            <span className="text-xs text-on-club-muted"># thursday-run</span>
          </p>
        </div>
        <div className="flex flex-col gap-2 border-b border-rule bg-card px-4 py-3">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-display text-display-sm uppercase">
            <span className="rounded-xs bg-club px-1.5 py-1 text-on-club">
              Today
            </span>
            <span>In 45 min</span>
            <span className="text-ink-2">19:00</span>
            <span className="text-ink-2">8.2 km</span>
            <span className="ml-auto">11 going</span>
          </p>
          <p className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">
              <span className="font-semibold">Canal loop to Lock 17</span>
              <span className="text-ink-2"> · Brindley Bridge</span>
            </span>
            <span className="flex h-8 shrink-0 items-center rounded-sm bg-club px-3 text-sm-strong text-on-club">
              ✓ Going
            </span>
          </p>
        </div>
        <ul className="flex flex-col gap-4 px-4 py-4">
          {PEOPLE.map((person) => (
            <li key={person.initials} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-card text-xs-strong text-ink-2">
                {person.initials}
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="flex items-baseline gap-2">
                  <span className="text-base-strong">{person.name}</span>
                  <span className="font-display text-display-2xs text-ink-3 uppercase">
                    {person.time}
                  </span>
                </p>
                <p className="text-base">{person.text}</p>
                {person.reaction && (
                  <p className="mt-0.5 flex h-7 items-center gap-1.5 self-start rounded-full border border-rule-strong px-2 text-xs-strong">
                    <span>{person.reaction[0]}</span>
                    {person.reaction[1]}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-2 px-4 pb-4 text-xs text-ink-2">
          <span className="flex gap-0.5">
            <span className="h-1 w-1 rounded-full bg-ink-3" />
            <span className="h-1 w-1 rounded-full bg-ink-3" />
            <span className="h-1 w-1 rounded-full bg-ink-3" />
          </span>
          Mei is typing…
        </p>
      </div>
    </div>
  );
}
