---
version: alpha
name: Usuals
description: Real-time messaging for clubs of friends. One shared product, with every club's own colors and crest inside it.
colors:
  primary: "{colors.club}"
  club: "#1E4A36"
  accent: "#FFD60A"
  shell: "#121417"
  shell-line: "#2A2E34"
  shell-text: "#E4E7EB"
  shell-muted: "#9BA1A9"
  presence: "#4ADE80"
  danger: "#C2362B"
  danger-tint: "#FFF4F2"
  ground: "#FFFFFF"
  card: "#EDF6F1"
  rule: "#E0E9E4"
  rule-strong: "#CAD8D0"
  rule-control: "#77847D"
  ink: "#121E18"
  ink-2: "#44514A"
  ink-3: "#5B6760"
  club-ink: "#1E4A36"
  club-deep: "#113E2B"
  club-active: "#2D5B45"
  on-club: "#FFFFFF"
  on-club-muted: "#C2D7CB"
  on-accent: "#121E18"
  mention: "#FAEDBD"
typography:
  display-2xs:
    fontFamily: Antonio
    fontSize: 0.6875rem
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.06em
  display-xs:
    fontFamily: Antonio
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.06em
  display-sm:
    fontFamily: Antonio
    fontSize: 1.0625rem
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.02em
  display-md:
    fontFamily: Antonio
    fontSize: 1.375rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: 0.01em
  display-lg:
    fontFamily: Antonio
    fontSize: 2.125rem
    fontWeight: 700
    lineHeight: 1
  display-xl:
    fontFamily: Antonio
    fontSize: 3.5rem
    fontWeight: 700
    lineHeight: 1
  display-2xl:
    fontFamily: Antonio
    fontSize: 5rem
    fontWeight: 700
    lineHeight: 0.95
  text-xs:
    fontFamily: Albert Sans
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.3
  text-xs-strong:
    fontFamily: Albert Sans
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1
  text-sm:
    fontFamily: Albert Sans
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
  text-sm-strong:
    fontFamily: Albert Sans
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1
  text-base:
    fontFamily: Albert Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.55
  text-base-strong:
    fontFamily: Albert Sans
    fontSize: 1rem
    fontWeight: 700
    lineHeight: 1.3
  text-lg:
    fontFamily: Albert Sans
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.3
rounded:
  xs: 0.375rem
  sm: 0.5rem
  md: 0.625rem
  lg: 0.75rem
  xl: 1.125rem
  full: 9999rem
spacing:
  "1": 0.25rem
  "2": 0.5rem
  "3": 0.75rem
  "4": 1rem
  "5": 1.25rem
  "6": 1.5rem
  "8": 2rem
  "10": 2.5rem
  "12": 3rem
  "16": 4rem
  "20": 5rem
components:
  switcher:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.shell-muted}"
    width: 4.75rem
  switcher-divider:
    backgroundColor: "{colors.shell-line}"
    height: 1px
  switcher-label:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.shell-muted}"
    typography: "{typography.display-2xs}"
  switcher-label-current:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.accent}"
    typography: "{typography.display-2xs}"
  club-crest-tile:
    backgroundColor: "{colors.club}"
    rounded: "{rounded.lg}"
    size: 2.75rem
  channel-list:
    backgroundColor: "{colors.club}"
    textColor: "{colors.on-club-muted}"
    typography: "{typography.text-sm}"
    width: 17rem
  channel-list-crest:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.club}"
    rounded: "{rounded.md}"
    size: 2.5rem
  channel-row-unread:
    backgroundColor: "{colors.club}"
    textColor: "{colors.on-club}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.sm}"
    height: 2rem
  channel-row-current:
    backgroundColor: "{colors.club-active}"
    textColor: "{colors.on-club}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.sm}"
    height: 2rem
  channel-search:
    backgroundColor: "{colors.club-deep}"
    textColor: "{colors.on-club-muted}"
    rounded: "{rounded.sm}"
    height: 2.25rem
  badge:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.text-xs-strong}"
    rounded: "{rounded.full}"
    height: 1.25rem
  meetup-row:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.display-sm}"
    rounded: "{rounded.md}"
  meetup-row-empty:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-2}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.md}"
  meetup-day:
    backgroundColor: "{colors.card}"
    textColor: "{colors.club-ink}"
    typography: "{typography.display-sm}"
  meetup-tonight:
    backgroundColor: "{colors.club}"
    textColor: "{colors.on-club}"
    typography: "{typography.display-sm}"
    rounded: "{rounded.xs}"
    height: 1.625rem
  button-primary:
    backgroundColor: "{colors.club}"
    textColor: "{colors.on-club}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.sm}"
    height: 2.25rem
  button-primary-hover:
    backgroundColor: "{colors.club-active}"
    textColor: "{colors.on-club}"
  button-secondary:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.sm}"
    height: 2.25rem
  button-danger:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.danger}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.sm}"
    height: 2.25rem
  button-secondary-hover:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
  message:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.text-base}"
  message-hover:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  message-meta:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-3}"
    typography: "{typography.display-xs}"
  message-secondary:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-2}"
    typography: "{typography.text-sm}"
  message-sending:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-3}"
    typography: "{typography.text-base}"
  message-failed:
    backgroundColor: "{colors.danger-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  message-failed-status:
    backgroundColor: "{colors.danger-tint}"
    textColor: "{colors.danger}"
    typography: "{typography.text-sm-strong}"
  avatar:
    rounded: "{rounded.md}"
    size: 2.5rem
  typing-dots:
    backgroundColor: "{colors.card}"
    textColor: "{colors.club-ink}"
    rounded: "{rounded.md}"
  mention:
    backgroundColor: "{colors.mention}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
  channel-mention:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.club-ink}"
  reaction:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.text-xs-strong}"
    rounded: "{rounded.full}"
    height: 1.75rem
  reaction-mine:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.text-xs-strong}"
    rounded: "{rounded.full}"
    height: 1.75rem
  tag-new:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.display-2xs}"
    rounded: "{rounded.xs}"
  tag-agent:
    textColor: "{colors.club-ink}"
    typography: "{typography.display-2xs}"
    rounded: "{rounded.xs}"
  new-line:
    backgroundColor: "{colors.accent}"
    height: 2px
  divider:
    backgroundColor: "{colors.rule}"
    height: 1px
  meter-track:
    backgroundColor: "{colors.rule-strong}"
    rounded: "{rounded.full}"
    height: 0.375rem
  composer:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.text-base}"
    rounded: "{rounded.lg}"
  jump-latest:
    backgroundColor: "{colors.club}"
    textColor: "{colors.on-club}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.full}"
    height: 2.125rem
  jump-new:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.text-sm-strong}"
    rounded: "{rounded.full}"
    height: 2.125rem
  presence-dot:
    backgroundColor: "{colors.presence}"
    rounded: "{rounded.full}"
    size: 0.625rem
  guest-banner:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.shell-text}"
    typography: "{typography.text-sm}"
  sheet:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
---

## Overview

Usuals is a real-time messaging app for clubs of friends: a run club, a gaming crew, a book club, a film club. It should feel like the noticeboard in the clubhouse, the place you check to see what's on, who's coming and what you missed. Not an office you log into.

**Sociable, dependable, lively.** Faces, names and reactions are everywhere. The next meet-up is always where you left it, and times are always right. The liveliness comes from activity, not decoration, so the conversation stays calm enough to read for minutes at a time.

**One product, every club's colors.** Usuals has its own neutral brand, and each club brings its own two colors and crest into it. Product chrome (the club switcher, the guest banner) stays neutral. Everything inside a club takes the club's colors. Club color only ever means "this club".

**The fixture board is the signature.** The next meet-up sits at the top of every channel like a line on a club fixture board: day, date, time and the club's measure in tall condensed capitals, with the title, who's going and the RSVP alongside.

The tokens in the front matter above are the source of truth; `starter/tokens.css` and `starter/tailwind.css` implement them, including the club color formulas and dark mode.

## Colors

**Fixed colors** never change between clubs: `shell`, `shell-line`, `shell-text` and `shell-muted` for product chrome; `presence` for online and away; `danger` and `danger-tint` for failed sends and destructive actions. `ground`, the conversation background, is white for every club in light mode.

**Club colors.** A club sets two colors, `club` and `accent`. Every other club color is derived from them in OKLCH, with relative color syntax (Safari and iOS 18 or later). `primary` is an alias of `club` for tools that look for a primary color; in code, use `club`. The values in the front matter are Lockside Runners' (the Towpath pair), so **in code, use the custom properties in `starter/tokens.css` (`var(--card)`), never these hex values**: every club derives its own. `tokens.css` holds the formulas, using CSS relative color syntax:

| Token | Used for |
|-------|----------|
| `club-deep` | Search field and hover in the channel list |
| `club-active` | The current channel; primary button hover |
| `on-club-muted` | Read channels and secondary text on the club color |
| `card` | Hovered messages, the meet-up row, cards |
| `rule`, `rule-strong` | Dividers; card and secondary button borders |
| `rule-control` | Borders that identify a control, like the composer (3:1 or more) |
| `ink`, `ink-2`, `ink-3` | Primary text; receding text; times and metadata |
| `mention` | Background behind @mentions |
| `club-ink`, `on-club`, `on-accent` | Club color used as text, borders and focus rings; text on the club color; text on the accent (it stays dark in dark mode) |

**Outside a club** (the landing page, sign-in, settings), Usuals uses its own neutral brand. Set `data-club="neutral"` there: it derives every token from the shell (`club` `#121417`, `accent` `#E4E7EB`), so `ink`, `card`, the rules and `button-primary` come out neutral in light and dark mode. The `--club` and `--accent` on `:root` are Towpath's, as a fallback; always set `data-club` on a page or a club's container.

**Curated pairs.** Clubs choose from eight pairs, in `tokens.css` as `[data-club="towpath"]` and so on. Setting `data-club` on any element re-derives every club color inside it. For colors stored with a club (the sample data's `colors.club` and `colors.accent`), put `data-club` and inline `--club` and `--accent` on the same element: the derived colors are only recalculated on `:root` and `[data-club]`.

`accent` on `club` is 3.4:1 at worst, enough for graphics and focus rings (crests, the agent's mark) but never for text.

To make a new pair, start with `club` between 0.28 and 0.38 OKLCH lightness and `accent` at 0.65 or above. The range alone doesn't guarantee a pass, so check these, in light and dark mode:

- 4.5:1 or more: `ink-3` on `card`, `danger` on `danger-tint`, `on-accent` on `accent`, `on-club-muted` on `club` and on `club-deep`, `on-club` on `club-active`, `club-ink` on `ground` and on `card`
- 3:1 or more: `rule-control` on `ground`, `accent` on `club`

**Custom themes.** A club's owner can leave the curated pairs for any two colors (the Club theme page). The nine checks above that involve a club's two colors run on them as they change, in both modes, from the same formulas as `tokens.css` (`src/lib/chat/theme.ts`; keep the two in step). A pair that fails any check can't be saved: each failure is named in plain words with its ratio and what to change, and one button moves both colors to the nearest that pass, keeping their hues. The preview shows the channel list, the meet-up, a message and a button in light and dark side by side, with the colors exactly as picked. A stored custom pair is checked again whenever it's shown, so no club can be unreadable.

**Dark mode** follows the device unless the person chooses Light or Dark in the Appearance sheet (the sun, moon or monitor button at the foot of the channel list); the choice is kept on that device. `<html>` carries `data-theme`, set by a script before the first paint so the page never flashes the wrong mode. In dark mode `ground`, `card`, the rules and the inks take dark, club-tinted values, `club-ink` lightens and `danger` lightens to `#FF8A7E`. Components using the tokens switch by themselves, so Tailwind's `dark:` variant (which follows `data-theme` too) is only for exceptions. `club` itself almost disappears on a dark `ground`, which is why borders, focus rings and graphics on `ground` or `card` use `club-ink`, and why anything filled with `club` there (the primary button, the pressed RSVP, send, the jump and tonight pills) gets a 1px `club-ink` border in dark mode.

## Typography

**Antonio** is the display face: tall and condensed, with the feel of a fixture board. **Albert Sans** is the text face: warm, open and easy to read at message size for minutes at a time. Both are free on Google Fonts: load Antonio at 600 and 700, and Albert Sans at 400 to 700. Loaded with a `<link>`, they match `tokens.css` as written; with `next/font`, point `--font-display` and `--font-text` in `tokens.css` at the variables it gives you.

- `display-2xs` and `display-xs` are labels: tags (AGENT, NEW), section labels (CHANNELS), message times and day separators. Set them in capitals.
- `display-sm` is the meet-up row: day, date, time, measure and going count, in capitals.
- `text-xs-strong` is the counts in unread badges and reaction pills.
- `display-md` is the club name; `display-lg` the channel name in the header, stepping down to 1.875rem on tablets and 1.5rem on phones. These keep their written case.
- `display-xl` and `display-2xl` are for the landing page only.
- `text-base` is messages, names (`text-base-strong`) and the composer. `text-sm` is topics and secondary text; `text-sm-strong` is buttons. `text-xs` is the typing indicator, "(edited)" and hints. `text-lg` is sheet titles on phones.

Neither face has tabular figures, so give anything whose figures change while you watch (the countdown, the going count, badge and reaction counts) a min-width, so the cells after it don't shift as it ticks. Never set message text in the display face. In Tailwind, every style is a `text-*` utility that carries its size, weight, line height and tracking; add `font-display` or `font-text`, and `uppercase` where the style calls for it (`font-display uppercase text-display-sm`).

## Layout

**The spacing scale and the tokens are the system; the layout is a default.** The columns, breakpoints and the meet-up row's wrap points below are one answer to the "moving between clubs and channels" design challenge. If your design goes another way, replace them here and keep the rest.

The conversation has 32px side padding on desktop, 24px on tablets and 16px on phones, and its messages stop widening at 55rem; the header, the meet-up row and the composer span the full column.

| Width | Layout |
|-------|--------|
| 1280px and up (`wide`) | Club switcher (4.75rem), channel list (17rem), conversation, and an open thread as a fourth column (25rem) |
| 1100 to 1279px (`desktop`) | Switcher, channel list and conversation; a thread overlays the conversation |
| 760 to 1099px (`tablet`) | Switcher and conversation; the channel list opens as an overlay |
| Below 760px | One screen at a time: your clubs and channels, the conversation, or a thread |

By default, the meet-up row is pinned above the conversation at every width. It's at least 3.25rem tall. It wraps by the header's width, not the viewport's (container queries): onto two lines at 820px and below, with the measure moving to the start of the title line at 420px and below ("8.2 km · Canal loop to Lock 17", in the text face), and onto three lines at 360px and below. Its type steps down at most twice (`display-sm` to 1rem, then 0.9375rem on phones) rather than shrinking to fit.

**Motion** uses one duration, 180ms, with ease-out, for hover, the switcher's current-club bar and panels. New messages may fade in. The typing dots, and the agent's caret while its reply streams in, are the only things that move on their own, because something really is happening. Respect `prefers-reduced-motion`.

## Elevation & Depth

The interface is flat and separated by tone: the shell, the club color and the white conversation. Shadows are only for things that float above the conversation: the message action bar (`--elevation-sm`), jump buttons (`-md`), the going list and an overlaying thread panel (`-lg`), and bottom sheets, cast upward (`-sheet`). `tokens.css` holds the values, which deepen in dark mode. The action bar gets a 1px `rule-strong` ring and the going list a 1px `rule` ring, so their edges hold on any background. Bottom sheets and the going list sit over a scrim of `shell` at 40% opacity on phones.

## Shapes

Rounded rectangles throughout. Avatars are rounded squares (`md`), never circles: circles are reserved for presence dots, unread badges, reaction pills, jump buttons and meters, so a status is never mistaken for a person.

## Components

**Club switcher.** A narrow `shell` column of crest tiles. Each tile is a line icon in the club's `accent` on its `club` color, with the club's next meet-up under it ("TONIGHT 19:00", "FRI 13 NOV", by the meet-up row's day rules below). The current club gets an `accent` ring and a white bar at the edge; clubs with unread messages get a white dot. A last tile, a plus outlined in `shell-line`, joins or starts a club. On phones the switcher becomes a row along the top of the channel list.

**Channel list.** The crest, club name and member count at the top, then search, channels and direct messages (each with a 1.25rem avatar and presence). Your own row sits at the foot: avatar, name, status and the way into settings. An unread channel's name is `text-sm-strong` in `on-club`, with its count at the end of the row. Mentions get their own badge ("@1"), and it's the loud one: the `badge` in `accent`. The plain count is quieter, `on-club` on `club-deep` with a 1px `on-club-muted` ring, so "someone mentioned you" stands out from "something new" by more than its number. Counts stop at "99+". Private channels show a lock instead of `#`. The search fill is only a shade off `club`, so its icon and placeholder are what identify it.

**Channel header.** On desktop and tablets: a `#` (or the lock) in `club-ink`, the channel name in `display-lg` `ink`, the topic in `text-sm` `ink-2` on one line, truncated, and the channel's actions at the right (search, members, pins). On tablets the topic drops, and a button that opens the channel list leads the header, with the club's unread count on it. On phones it becomes the `club` bar below.

**Buttons.** 0.875rem side padding; on phones, the main touch controls (send, back, the RSVP) are at least 2.75rem in both directions. Destructive actions use `button-danger` with a 1px `danger` border, never white on `danger`, which fails in dark mode.

**Focus.** A 2px `club-ink` outline, offset 2px. On the club color it's `accent`, and on the shell it's white. Keep the ring outside the element, so it sits on `club` rather than `club-active` (where `accent` can fall under 3:1); in a scrolling list, give the list enough padding that the ring isn't clipped. Where a field shows focus some other way (the composer's border, the single field of the quick switcher and search dialogs), don't remove the outline: make it transparent. Forced colors (Windows High Contrast) replace border and background colors, and paint a transparent outline in a system color, so the ring is there for the people who need it.

**The meet-up row.** A strip of cells separated by dotted `rule-strong` lines: day, date, time, measure, the title in `text-sm-strong`, up to three faces with the going count, then the RSVP. The RSVP is a `button-primary` toggle with a tick when you're going and a `button-secondary` when you're not. The place follows the title in `ink-2` on one-line rows (headers wider than 820px), and always appears in the going list and the meet-up sheet. The row's states change cells in place, so it never gets longer:

| State | When | Day and date cells | The rest of the row |
|-------|------|--------------------|---------------------|
| Upcoming | Two days or more away | The day and the date | Title, faces, going count, RSVP |
| Tomorrow | The day before | "Tomorrow" and the date | As upcoming |
| Tonight or today | On the day, and from two hours before the start even across midnight | The `meetup-tonight` pill ("Tonight" once it's 17:00 or later in the meet-up's time zone, "Today" before), then the countdown in place of the date ("IN 45 MIN" under two hours, "IN 3 HRS" from then) | As upcoming |
| Went | Once its start time has passed | Grayed to `ink-3` | "went" and a button to plan the next one |
| Canceled | Until someone plans the next one | The day, date and time struck through | "Canceled." and the reason in place of the title; no faces or RSVP; a button to plan the next one |
| None | No upcoming meet-up | `meetup-row-empty`: a 1.5px `rule-strong` outline | An invitation in `ink-2` and a button to plan one |

**The meet-up on phones.** The channel header becomes a `club` bar at least 3.5rem tall: a back button (with the number of unread messages waiting in the club), the channel name in `on-club` with a decorative `#` in `accent` (hidden from screen readers, so it isn't text), and the channel's actions. The meet-up row sits under it, full width with square corners: day, date and time on the first line with the RSVP (2.75rem tall) at the end, the title on the second, and the going count under the RSVP, wrapping at the widths in Layout. Selecting the row or the going count opens the meet-up sheet: the day and time in the display face at 1rem in `club-ink`, the title in `text-lg`, the place, measure and organizer in `ink-3`, a full-width 3rem RSVP, then everyone who's going.

**Mentions.** People are a semibold `@name`; channels are a semibold `#name` (or the lock and name, for a private one). The `@`, `#` or lock and the weight are what set them apart from the text around them, not the color alone.

**Messages.** A 2rem avatar on phones, 0.75rem from the text. Rows have 0.375rem by 0.75rem padding and bleed 0.75rem into the gutter, so the hover background lines up with the conversation's edge. Grouped messages drop the avatar and name, and show their time in the avatar's space on hover or focus. Reactions are pills with a `rule-strong` border; yours have a `club-ink` border. The typing indicator is a fixed line between the conversation and the composer, so it never moves the messages: the dots, then "Fran is typing…".

**Sending and failed messages.** "Sending…" goes after the text, where "(edited)" goes. A failed message keeps its text, with a status line underneath: an alert icon, "Not sent.", and "Try again" and "Delete" as underlined text buttons.

**Connection bar.** While the live connection is down, a strip lies over the top of the message list, so nothing moves when it comes and goes: `card` with a 1px `rule` line under it, `text-sm` in `ink`, centered, with a 16px wifi-off icon in `ink-2` before "You’re offline. Reconnecting…" (or "Connecting…" before the first connection). It waits two seconds before showing, so a blip never flashes it, and it's a polite status for screen readers.

**New messages.** A line with a `tag-new` at its end marks where unread messages start. Jump buttons are pills: `jump-new` while unread messages are out of view, `jump-latest` otherwise.

**Composer.** A `rule-control` border that turns `club-ink` on focus (with a transparent outline as well, see Focus), tool buttons in `ink-2`, and a solid `club` send button. Typing `@` or `#` opens a suggestion list just above the field: a popover on `ground` with `lg` corners, `elevation-lg` and a 1px `rule` ring, at most six rows of `text-sm` (2.75rem tall on phones, 2.25rem from tablets up), each with a 1.25rem avatar or a `#`. The highlighted row is `card` and semibold.

**The agent.** An agent's avatar is its mark in `club` on an `accent` tile, with an outlined, unfilled `tag-agent` ("AGENT") beside its name; on the club color (the DM list), the tag and its outline are `on-club-muted`. Its approval card has a `rule-strong` border, a `button-primary` naming the action and a `button-secondary` "Not now". Once decided, it folds into one `text-sm` `ink-2` line, with a tick in `club-ink` when it was approved or a cross in `ink-3` when it wasn't. At the monthly cap, the answer is replaced by a card with a `meter-track` filled in `club` and the count ("300 of 300").

**Guest banner.** On full-stack, a full-width strip above the app, with a white button for its call to action.

**Sheets (phones).** A short grab handle in `rule-strong`, and actions as full-width rows at least 2.75rem tall.

**Presence.** Three shapes, so color is never the only difference: a filled dot on the corner of the avatar for online, a ring for away, and no mark for offline. The dot and ring are edged in the color behind them. On the club color and the shell they're `presence` (3:1 or more). On `ground` and `card`, `presence` is under 2:1, so draw the away ring in `ink-3` and don't rely on the dot alone: group people under "Online" (including away) and "Offline", or label the state. A DM's header and a channel's member list sit on `ground`, so both write the state out ("Online", "Away", "Offline") in `text-sm` `ink-2` beside the mark. Your own row at the foot of the channel list carries your own mark, so you can see how you look to everyone else.

**Icons.** Lucide, or Phosphor or Tabler at the same settings: round joins, a 1.75px stroke, 20px for actions and navigation, 18px in buttons, 16px inline. Crests use the same style at a heavier 2.25px stroke.

**Avatars and photos.** Generated avatars use DiceBear's Notionists style from each member's seed, on a pale tile (the `backgroundColor` list in `data/README.md`), so the line drawing holds on the club color and in dark mode. Photos keep their aspect ratio, up to 340px wide on desktop and full width on phones, with `md` corners and reserved space while they load.

**Logo.** The badge: a club badge with a speech-bubble tail and a U cut out of it, in `starter/logo/`. Use `usuals-mark.svg` above 24px. At 24px and below use `usuals-mark-small.svg`, a squarer bubble with a wider tail, which keeps it from reading as a security shield. Like all product chrome, the mark is one color and never a club's: `shell-text` on the shell, `ink` on light grounds. Both marks fill with `currentColor`, which an `<img>` can't set (it renders black), so inline them and set `color`. `favicon.svg` is the small mark for `<link rel="icon">` only, dark in a light browser and light in a dark one. At the top of the club switcher the mark stands alone, about 2.125rem tall. Beside the wordmark it's about 0.9 times the wordmark's font size, 0.3125rem away, with its tail on the baseline, and `aria-hidden="true"` so the name isn't read twice.

**Wordmark.** "usuals" in lowercase Antonio Bold, in `shell-text` on the shell.

**Club tiles: unread, mentions and the plus.** A club with unread messages gets a small white dot on the tile's top corner, edged in `shell`. If any of them mention you, the dot becomes a count in that club's `accent` with `on-accent` text (the same badge as the channel list), so a mention is a different shape, not just a different color. After the last club there's a plus tile: the same size, outlined in `shell-line` with the plus in `shell-text`. For members it starts a club; for guests it leads to sign-up.

**Club form (start a club, edit a club).** One column, 1.5rem between fields: name, description (two rows, with a count of what's left in `text-xs` `ink-3`), then the crest and colors as radio groups under `text-sm-strong` legends. Crests are a six-across grid of square tiles with a `rule-strong` border; the chosen one fills with `club` and shows its icon in `accent`, so the picker previews the club as you choose. Colors are tiles in each pair's own `club` and `accent` (two across on phones, four on tablets and up), named in `on-club`; the chosen one shows a tick on its `accent` square, so the choice isn't carried by color. Errors sit above the fields in `danger` on `danger-tint`.

**Confirmation dialog.** A native dialog, centered, up to 24rem wide: `ground` with `lg` corners, `elevation-lg` and a 1px `rule` line, over a 40% `shell` backdrop. The title is `text-base-strong` and says what will happen ("Delete Lockside Runners?"), the body in `text-sm` `ink-2` says what's lost, and the buttons sit at the bottom right: cancel first and focused, then the action in `button-danger`, named for what it does rather than "OK".

**Browse channels and a channel's own page.** The channel list shows only the channels you're in, with a "Browse channels" row under them (a 16px plus, the same height and hover as a channel row). Browse is a plain list on `ground`, rows divided by 1px `rule` lines: the name in `text-base-strong` with its `#` or lock in `club-ink`, a line in `text-sm` `ink-2` (member count, "Joined", topic), and a `button-secondary` "Join" at the right for the ones you're not in. A channel's header has a people icon with the member count at its right edge, which opens the channel's page: name and topic, members, adding someone (a native select and a `button-secondary`), then leaving and deleting, each behind a confirmation dialog. Destructive sections come last, most destructive at the bottom.

**Reading without joining.** A public channel you haven't joined shows its messages with a bar where the composer would be: `card` with a 1px `rule` line above, a sentence in `text-sm` `ink`, and a `button-primary` "Join channel".

**Direct messages.** Under the channels, a "Direct messages" section lists your conversations, most recent first: the same row as a channel, with the person's 1.25rem avatar and presence mark in place of the `#`, and one `badge` in `accent` for unread (every message in a DM is for you, so there's no separate mention badge). Under it, the member list is how you start one: each person's row is a button, with the same hover as a channel row. A DM's header shows the person's avatar and name in place of the `#` and channel name, and has no topic or members button.

**Account forms and your profile.** Sign-up, sign-in, forgotten password and new password are one narrow column (24rem) under the wordmark: a `display-lg` title, fields with their labels above and errors below in `danger`, one full-width `button-primary`, and a line of `text-sm` links to the form you might have wanted instead. A notice ("check your email") is `ink` on `card`; a problem is `danger` on `danger-tint`. Your profile is the same column, a little wider: your picture at 5rem beside a `button-secondary` "Upload a picture" (and "Use the drawn one" once you have one), then your name. Your own row at the foot of the channel list is the way in.

**Quick switcher.** A "Jump to…" button sits at the top of the channel list: a channel-row-sized field on `club-deep` with a 16px search icon and the shortcut at its end. It opens a dialog near the top of the screen, up to 32rem wide: `ground` with `lg` corners, `elevation-lg` and a 1px `rule` line, over a 40% `shell` backdrop. A 3rem field with a 20px search icon and no outline of its own (the dialog's edge is its frame), a 1px `rule` line, then rows 2.5rem tall (2.75rem on phones): a 1.5rem mark (the club's crest in its own colors, a person's avatar, or a `#` or lock in `ink-2`), the name, its club in `ink-2`, and the unread count as text at the end ("4 new"). The current row is `card` and semibold; unread rows are semibold too, so the count is never the only sign.

**Message actions and reactions.** The action bar floats at the top right of a message, half above it: `ground` with `md` corners, `elevation-sm` and a 1px `rule-strong` ring, holding 2rem buttons (three quick reactions, the picker, copy) that fill with `card` on hover. Reaction pills sit under the message, 0.25rem apart: the emoji, then the count; yours get the `club-ink` border and `card` fill, and say so to a screen reader as a pressed button. A last pill with a smiley-plus opens the picker. Hovering or focusing a pill shows who reacted in a small `shell` tooltip with white `text-xs`. On touch screens (and on Enter from a message) the actions are a sheet: a grab handle, the message quoted on `card`, five quick reactions as 2.75rem circles with a sixth for the picker, "Who reacted" by emoji, then the actions as rows. From `tablet` up the same sheet is a panel in the middle of the screen, up to 24rem wide, with `elevation-lg`.

**Emoji picker.** Inside the sheet: a search field with a `rule-control` border, then the emoji in eight columns under `display-xs` group headings in `ink-3`. Each emoji is a square button that fills with `card` on hover; the grid is one Tab stop, moved through with the arrow keys.

**Threads.** A message with replies gets a summary line under it: up to three 1.25rem avatars, "4 replies" in `club-ink` `text-sm` semibold, then "Last reply 19:42" in `text-xs` `ink-3`. For someone in the thread with replies to read, the count goes bold and a `tag-new` beside it says how many ("2 NEW"). The whole line is the link. The thread panel has a header ("Thread" in `display-md`, the channel under it in `text-xs` `ink-2`, a close button at the end), the parent message, a "4 REPLIES" label in `display-xs` `ink-3` with a `rule` line running from it, the replies, a typing line and a composer. Days aren't separated inside a thread: it reads as one conversation. As a fourth column it has a 1px `rule` left border and no shadow; overlaying, `elevation-lg` and a 1px `rule` ring; on phones it's full-screen with the club-colored header and a back chevron in place of the close button. In the channel list, a channel with unread thread replies gets a 0.5rem `on-club` dot before any count.

**Meet-up sheet and form.** The going count (with its faces) is one button, and opens the meet-up in the shared sheet: day, countdown and time in the display face at 1rem `club-ink`, the title in `text-lg`, place, measure and organizer in `text-sm` `ink-3`, a full-width RSVP, then everyone going with 1.75rem avatars, you first. The organizer and the club's owner get "Edit" (`button-secondary`) and "Cancel meet-up" (danger) under a `rule` line. Planning and editing share one form in the same sheet: what, where, the measure, date and start time side by side, and the time zone of the place, which starts as the planner's own. Canceling asks for a reason first. A canceled row shows "Details" in place of the faces, and a row that's over shows "Plan the next one" where the RSVP was. In the club switcher, the caption under a tile is `display-2xs` in `shell-text`.

**Notification control.** A bell at the end of a channel's header, the same size and color as the members link beside it, and its icon is the setting: a bell for everything, an @ for mentions only, a crossed bell for muted. It opens the shared sheet with the three choices as bordered rows (`rule-strong`, `md` radius, at least 3.5rem tall): icon, label in `text-sm-strong`, one line of explanation in `text-xs` `ink-2`, and the chosen one on `card` with a `club-ink` border and tick. In the channel list a muted channel carries a 0.875rem crossed bell in `on-club-muted` before any badge.

**Search.** Reached from "Search messages" under the quick switcher's field in the channel list, and from a search icon in every channel's header (the only way in on a phone). It opens a dialog like the quick switcher's, up to 36rem wide: a 3rem field, then results as rows on `ground` that fill with `card` on hover and focus. Each row has the sender's 1.75rem avatar, their name in `text-sm-strong`, the channel in `text-xs` `ink-2` with its `#` or lock, the time in `ink-3` at the end, and under them up to 180 characters of the message around the first match in `text-sm` `ink-2`. A matched word is `ink`, semibold, with a 2px `club-ink` underline: never the `mention` tint, which means "@you". With no results the dialog says so in `text-sm-strong` and suggests what to try in `text-sm` `ink-2`. A message opened from a result is marked for a moment with `card` and a 3px `club-ink` bar on its leading edge.

**Attaching a photo and the photo viewer.** An attach button (an image-plus icon in `ink-2`, the size of the send button) leads the composer. An attached photo sits inside the composer's border, above the field and divided from it by a `rule` line: a 4rem square thumbnail with `md` corners, a description field 2.25rem tall with a `rule-control` border, under it a 0.375rem progress bar (`club-ink` on `card`, fully rounded) with the percentage in `text-xs` `ink-2`, then "Ready to send." in `ink-3`, or the error in `danger` with a way to try again; a remove button ends the row. The thumbnail is at half strength until the upload finishes. In a message a photo is a button with `md` corners on `card` (the space it holds while loading), at most 28rem tall. The viewer fills the screen in `shell` at 95%: the photo contained in the middle, its description under it in `text-sm` `shell-text`, and a 2.75rem close button at the top right with an `accent` focus ring.

**Links and link preview cards.** A web address in a message is `club-ink` and underlined (the underline goes on hover). The first one's card sits under the message, at most 28rem wide: `ground` with a 1px `rule` border and `md` corners, turning `card` on hover. Its image fills the top in a fixed 1.91:1 box on `card`, cropped to fit, so the space is the same whether or not the page said how big the image is; a broken image takes the box away and leaves the rest. Under it, with 0.75rem at the sides: the title in `text-sm-strong` `ink`, the description in `text-sm` `ink-2` (two lines each at most), and the site's name in `text-xs` `ink-2`. The whole card is one link.

**The landing page.** Neutral brand throughout, with club color appearing only inside pictures of clubs. A header with the wordmark and the two account links; a hero with a small outlined label in `display-xs` capitals, the headline in `display-xl` (`display-2xl` from tablets up), a `text-lg` paragraph in `ink-2`, and the two actions 3rem tall on phones: "Try as guest" as `button-primary`, "Sign up" as `button-secondary`. Beside it from desktop up, under it otherwise, a drawing of a run club's channel on `ground` with `lg` corners, `elevation-lg` and a 1px `rule` ring. Then a band on `card` with four club tiles, each in its own pair (`club` ground, `accent` crest tile, `lg` corners); four features in two columns, each with an icon on a `card` tile; and a closing band on `shell` with a white button, like the guest banner's. Sections are capped at 72rem wide with 1rem side padding on phones and 2rem from tablets up.

**Guest banner, as built.** 2.75rem tall on phones and 2.5rem from tablets up, on `shell`: "You're a guest. Nothing you do here is saved." in `text-sm` `shell-text` (shortened on phones), and a 2rem white "Sign up" button with `shell` text inside a full-height touch target.

**Not covered here.** Forms (sign-up, settings, creating a club or a meet-up), dialogs and confirmations, the emoji picker, link preview cards, the full-size photo viewer, search results, thread summaries, loading skeletons and an empty channel are yours to design. Keep them on the system: fields like the composer (a `rule-control` border that turns `club-ink` on focus), with a `text-sm-strong` label above and errors in `text-sm` `danger` below; dialogs and popovers on `ground` with `lg` corners, `elevation-lg` and a 1px `rule` ring, dialogs over a 40% `shell` scrim at every width; skeletons in `card`. Search results need a highlight for matched terms that isn't `mention`, which means "@person". When you design one of these, add it here.

## Do's and Don'ts

- Accessibility lives in `guidance/accessibility.md`, which stays out of your repo. Where it's missing (a cloud agent working from the repo), keep at least this: announce new messages through a separate, visually hidden polite live region, never by making the message list itself live.
