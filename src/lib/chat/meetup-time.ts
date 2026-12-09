// How a meet-up's start reads. A meet-up happens somewhere, so its day and
// clock time are always read in that place's time zone, whoever's looking
// and wherever they are; only the countdown is about the reader's now.

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
// From this long before the start, it's "today" even across midnight, and
// the countdown is in minutes.
const SOON = 2 * HOUR;
// "Tonight" from this hour, in the meet-up's zone.
const EVENING = 17;

export type MeetupWhen = {
  state: "upcoming" | "tomorrow" | "today" | "went";
  // "THU", "TOMORROW", "TODAY" or "TONIGHT".
  day: string;
  // "5 NOV", or on the day the countdown: "IN 45 MIN", "IN 3 HRS".
  date: string;
  // "19:00", with the zone ("19:00 GMT") for a reader somewhere else.
  time: string;
  // The whole thing in words: "Thursday 5 November at 19:00".
  spoken: string;
};

// The calendar date and clock time of an instant in a time zone.
function fieldsIn(timeZone: string, at: number) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(at);
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value);
  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
    hour: part("hour"),
    minute: part("minute"),
  };
}

// A zone the browser doesn't know (an old browser, a typo in the data)
// falls back to UTC rather than breaking the row.
export function safeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

export function meetupWhen(
  startsAt: string,
  zone: string,
  now: number,
): MeetupWhen {
  const timeZone = safeZone(zone);
  const start = Date.parse(startsAt);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone, ...options }).format(start);

  const there = fieldsIn(timeZone, start);
  const here = fieldsIn(timeZone, now);
  // Whole calendar days between now and the start, in the meet-up's zone.
  const days = Math.round(
    (Date.UTC(there.year, there.month - 1, there.day) -
      Date.UTC(here.year, here.month - 1, here.day)) /
      DAY,
  );
  const left = start - now;

  // The same clock time means the reader is in step with the meet-up;
  // otherwise say whose clock this is.
  const clock = format({ hour: "2-digit", minute: "2-digit" });
  const mine = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(start);
  const zoneName =
    clock === mine
      ? ""
      : (new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "short" })
          .formatToParts(start)
          .find((p) => p.type === "timeZoneName")?.value ?? "");
  const time = zoneName ? `${clock} ${zoneName}` : clock;

  const weekday = format({ weekday: "short" });
  const date = format({ day: "numeric", month: "short" });
  const spoken = `${format({ weekday: "long", day: "numeric", month: "long" })} at ${time}`;

  if (left <= 0) return { state: "went", day: weekday, date, time, spoken };

  if (days <= 0 || left < SOON) {
    const countdown =
      left < SOON
        ? `In ${Math.max(1, Math.ceil(left / 60_000))} min`
        : `In ${Math.floor(left / HOUR)} hrs`;
    const tonight = here.hour >= EVENING;
    return {
      state: "today",
      day: tonight ? "Tonight" : "Today",
      date: countdown,
      time,
      spoken: `${tonight ? "Tonight" : "Today"} at ${time}, ${countdown.toLowerCase().replace("hrs", "hours").replace("min", "minutes")}`,
    };
  }

  if (days === 1)
    return {
      state: "tomorrow",
      day: "Tomorrow",
      date,
      time,
      spoken: `Tomorrow, ${spoken}`,
    };
  return { state: "upcoming", day: weekday, date, time, spoken };
}

// The instant a date ("2026-11-05") and time ("19:00") name in a zone.
export function zonedToInstant(date: string, time: string, zone: string) {
  const timeZone = safeZone(zone);
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  // How far ahead of UTC the zone's clocks are at an instant.
  const offset = (at: number) => {
    const f = fieldsIn(timeZone, at);
    return Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute) - at;
  };
  // Twice, so a start near a clock change lands on the right side of it.
  const first = wall - offset(wall);
  return new Date(wall - offset(first)).toISOString();
}

// The other way: what a form's date and time fields hold for an instant.
export function instantToFields(startsAt: string, zone: string) {
  const f = fieldsIn(safeZone(zone), Date.parse(startsAt));
  const two = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${f.year}-${two(f.month)}-${two(f.day)}`,
    time: `${two(f.hour)}:${two(f.minute)}`,
  };
}
