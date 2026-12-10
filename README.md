# Usuals: [Your Name]

A real-time messaging app for clubs of friends, with channels, threads, reactions, photos, presence and the next meet-up.

**Challenge:** [Group chat app on Frontend Mentor](https://www.frontendmentor.io/challenges/group-chat-app)

**Live URL:** https://group-chat-app-one.vercel.app
**Guest URL:** https://group-chat-app-one.vercel.app/guest
**Path:** Full-stack

![Screenshot of your solution](./screenshot.png)

---

## Overview

<!-- Brief description of your implementation. What did you build? What's the experience like? -->

Usuals is group chat built around the thing a club does, which is meet. Each club has its own colors and crest, public and private channels, direct messages, and a next meet-up pinned to the top of its channel with a one-tap RSVP. Messages, reactions, typing, presence and RSVPs arrive live. Replies collect in threads beside the channel, unread counts and mentions follow you across clubs, and each channel can be turned down to mentions only or muted. Members can share photos, see what a link is before opening it, and search every message they're allowed to see.

A visitor can try all of it without an account: the guest URL opens a run club 45 minutes before its Thursday run, with three other clubs to switch to, and a scripted two and a half minutes of people arriving, typing, replying and reacting. Nothing a guest does leaves their tab.

### Tech Stack

<!-- List your technology choices -->

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| Database | Supabase (Postgres) |
| Authentication | Supabase Auth |
| Real-Time | Supabase Realtime |
| Link Previews | A Next.js route handler on the Node.js runtime |
| File Storage | Supabase Storage |
| Hosting | Vercel |
| Styling | Tailwind CSS v4 on the tokens in `starter/tokens.css` |
| Other | zustand (the chat's one store), lucide-react (icons), DiceBear (generated avatars, drawn on the server), ipaddr.js (checking addresses before fetching a link) |

---

## Design Decisions

These are the product and design choices I made where the spec left room for interpretation.

### Conversation Threading Model

<!-- How did you solve the "braided conversation" problem? What threading approach did you choose and why? -->

**The problem I was solving:** Club chats braid. Someone asks whether the towpath is lit, three people answer, and meanwhile someone's selling shoes. Replies lose the message they were answering, and a newcomer can't tell which conversation is which.

**My approach:** Threads branch off a message. Any message has "Reply in thread" (on the action bar, and in the press-and-hold sheet on touch screens). The thread shows the message at the top, then its replies and its own composer. On wide screens (1280px and up) it's a column beside the conversation; between 760px and 1279px it lies over the conversation's right edge; on phones it's a screen of its own. The open thread is part of the address (`?thread=<message id>`), so the back button or gesture closes it and a thread can be linked to.

The channel finds out through a summary line on the parent message: a few repliers' faces, the reply count, and when the last one came, updating live. Replies never appear in the channel itself, so a busy thread can't braid it again.

A reply is unread only for the people in the thread: whoever wrote the parent, replied, or was mentioned. For them the summary goes bold with a "new" count, and the channel gets a small dot in the list (quieter than a message count, and separate from it). Everyone else just sees the reply count change. Opening the thread reads it, on every device.

**Why I chose this approach:** A club channel is mostly short exchanges, with the occasional question that needs six answers. Threads keep those six answers together without asking anyone to name a topic first (too much ceremony for "who has the bibs?") and without quoting, which keeps the braid and only labels it. The summary line is the trade: the channel stays readable, and the thread stays one click from where it started, so the discussion everyone needed isn't buried. Notifying only the people in the thread follows from the same idea: a thread is a side conversation, and a side conversation shouldn't light up the channel for people who aren't in it.

It doesn't solve the book club's spoiler problem on its own. A thread hides replies behind a click, which helps, but the parent message is still in the open. That needs its own answer (a spoiler channel per section is what the sample club does).

*(Decided before stage 1 and at the start of stage 4; built in stage 4.)*

**What I'd do differently:**

### Moving Between Clubs and Channels

<!-- How do people switch clubs, find channels and DMs, and see what's unread? How does it work on a phone? -->

**The problem I was solving:**

**My approach:** A narrow column of club tiles is always there (a row along the top on phones), each in its club's own colors, so you know where you are by color before you read a word. A tile shows a white dot when anything is unread and a count when someone has mentioned you, so "something new" and "someone needs you" look different from across the room; the club's next meet-up joins it in stage 4. Inside a club the list has two sections: channels in alphabetical order, so each one always sits in the same place, then direct messages with the most recent first. Unread rows go bold with a count but never move, because a list that reshuffles under your thumb is worse than one you have to scan. The list shows only the channels you're in; a "Browse channels" row opens every public channel with its topic and member count, which keeps a club with thirty channels as easy as one with five. On phones it's a list you go back to, with the unread count for the rest of the club on the back button. A quick switcher (Ctrl/Cmd+K, or the "Jump to…" button at the top of the list, so it's never keyboard-only) jumps to any channel, DM or club by typing a few letters. Before you type, it lists what's waiting for you first, then the club you're in, so it doubles as "what's new across all my clubs". You start a DM by picking someone in the club's member list. *(Decided at the start of stage 3.)*

**Why I chose this approach:**

**What I'd do differently:**

### Notification Controls

<!-- How did you give members control over notifications without overwhelming them? -->

**The problem I was solving:** A club's channels aren't equally important to everyone. The Thursday run matters to a runner every week; the kit swap matters twice a year. Without a way to turn a channel down, every badge looks the same and the ones that matter get lost.

**My approach:** One setting per channel, with three choices: everything, mentions only, or muted. It's changed from a bell in the channel's header, whose icon is the current setting, and it controls what the app already uses to get your attention: unread counts, mention badges, thread dots and the club switcher.

- **Everything** (the default for every channel, including ones you create or are added to): a count for each new message, a dot for replies in your threads, and mention badges.
- **Mentions only:** just a badge when someone mentions you by name, on the channel and on the club's tile.
- **Muted:** the channel shows a crossed bell and nothing from it reaches the club's tile or the "back to channels" count on phones. A direct mention still shows its badge beside the channel itself, so being asked for by name is never lost.

The setting only changes badges. Messages still arrive, and the "new" line still marks where you left off, because the counts underneath are kept as they are and the setting decides which of them show. DMs have no setting: a DM is always for you.

**Why I chose this approach:** The app has no push or browser notifications, so the honest thing to control is the surface it does have. One control per channel, placed where the noise is, is findable without a settings page and can't become as overwhelming as what it tames. I left out quiet hours for the same reason: a badge doesn't interrupt anyone at night, so a quiet-hours setting would have had nothing real to change. A person's setting and read position are private to them: other members can't read either.

**What I'd do differently:**

### Design System

<!-- Did you keep the DESIGN.md you started with, adapt it, or replace it? What did you change, and why? -->

I kept the `DESIGN.md` I started with and added to it. Its tokens, type scale and club color pairs are unchanged, and the code uses them through `starter/tokens.css` and `starter/tailwind.css` only. What it left open, I designed on the same system and wrote back into it as I went: forms and dialogs, the emoji picker, thread summaries and the thread panel, the meet-up sheet and form, the notification control, search results, the photo viewer and composer preview, link preview cards, the landing page, and the guest banner's exact measurements.

### Other Design Choices

<!-- Document any other significant design decisions: the meet-up, the composer, message actions on phones, presence, the landing page, the guest experience. -->

---

## Technical Decisions

<!-- The architecture behind the product. One short paragraph each: what you chose, why, and what you traded away. A diagram of how a message travels from one browser to another is worth adding. -->

- **Real-time transport and hosting:**
- **Optimistic sends:** a message appears at once with an id made in the browser, marked as sending. The database keeps that id unique per author, so the confirmed message replaces the optimistic one in place, whether it comes back from the insert or over the live connection first. A send with no answer in 10 seconds is marked failed, with "Try again" and "Delete"; a retry reuses the same id, so a send that did arrive can never appear twice. The trade-off: a failed message waits for you to retry it, rather than queuing and sending itself.
- **Reconnect and replay:** Supabase's client reconnects on its own with a stepped backoff (1, 2, 5, then 10 seconds) and rejoins each topic. Whenever the connection comes up, the first time included, each open channel fetches everything from 30 seconds before its newest confirmed message and merges it by id, since a message can commit after one with a later time. If more than 100 messages were missed, the channel reloads its newest page instead. The same catch-up runs when a sleeping tab becomes visible. Presence is forgotten while offline, so nobody stays stuck "online". The trade-off: catch-up costs one query per open channel on every reconnect.
- **Unread state:** each person has one read position per channel (`last_read_at`), and counts are worked out from it by a database function rather than stored, so they can't drift. A channel counts as read once its newest message is on screen in a visible tab. The browser keeps its own counts as messages arrive and writes the read position at most every 0.8 seconds. Reading on one device reaches your others through a private Realtime topic per person, and they refetch their counts. The "new" line stays where it was when you opened the channel. The trade-off: counting on every load is a query over recent messages, fine at this size and worth a stored counter at a much bigger one.
- **Channels and privacy:** nobody writes to the channel tables directly. Creating, joining, leaving, editing, adding people and deleting each go through a database function that checks who's asking, so the permissions live in one place and can't be skipped by calling the API. A private channel doesn't exist for anyone outside it: row-level security hides its row, its members and its messages, and every function answers "no such channel" for one you can't see, exactly as for an id that was never a channel. News of a public channel goes to the club's real-time topic; news of a private one goes only to each of its members' own topics, so non-members don't even learn that something changed. A mention of a channel you can't see renders as a locked "private channel" (a deleted channel reads the same, because telling them apart would mean confirming that a hidden channel exists). In a private channel, `@` suggestions offer only its members. A private channel whose last member leaves is deleted, since nobody could ever open it again. Whether a channel is private is fixed when it's made.
- **Direct messages:** a DM is stored as a channel: private, with no name, and with exactly its two people as members. That one decision means everything a channel has holds for a DM without a second copy of it to keep in step: row-level security and the real-time topic admit only its two members, sending, paging, read state and unread counts are the same code, and leaving a club ends its DMs along with its channels. A DM belongs to one club (a pair of people has one per club they share), and opening one is the same call whoever starts it and however many times, so two people starting at once still get one conversation. The channel functions treat a DM as "no such channel", so it can't be renamed, added to or deleted. A DM shows in your list once something has been said in it, so opening one by mistake leaves nothing behind for either person.
- **Password reset and emailed links:** asking for a reset says the same thing whether or not the email has an account, so the form can't be used to find out who's signed up. The link in the email lands on one route (`/auth/confirm`), which trades its one-time code for a session and sends you on to choose a new password; the same route finishes sign-up confirmation and carries on to wherever you were going, such as an invite link. A link that's expired, already used, or opened in a different browser from the one that asked for it goes back to the request form with an explanation. Where a link may send you afterwards is checked against the app's own paths, so an emailed link can't be made to bounce someone to another site.
- **Avatars:** everyone starts with a drawn avatar generated from their profile, and can upload a picture instead. The browser crops it to a square and shrinks it to a 256px JPEG before uploading, which keeps uploads tiny and drops the location and time a phone camera embeds. Pictures go straight to a public storage bucket: avatars are shown to everyone you share a club with, so a plain URL is simpler and faster than minting signed links for every face in a list (photos posted in channels will get a private bucket). Each account can write only to its own folder, and the database refuses a profile that points at anyone else's file. Each upload gets a new file name, so no browser keeps showing the old picture.
- **Reactions:** a reaction is one row (one person, one emoji, one message), so adding and taking back are both safe to repeat and two people reacting at once can't overwrite each other. Yours shows the moment you press, and is undone if the database refuses it. Each row carries its message's channel, and the database insists the two agree, so the same privacy rule covers reactions as messages: a private channel's reactions reach only its members, live and on load. After a dropped connection the app asks again for the reactions on everything it has loaded, since a reaction can land on a message of any age. The emoji picker is a curated set of about a hundred with names, not all of Unicode: small to send, searchable, and every emoji has a name for a screen reader ("3 thumbs up reactions").
- **Meet-ups and time:** a meet-up happens at a place, so it's stored as the instant it starts plus that place's time zone. The day and clock time are always read in the meet-up's zone ("19:00" means 19:00 where the run is, with the zone named for anyone whose own clock differs), and "Tonight", "Tomorrow" and the countdown are worked out from the instant, so they're right for a member who's traveling. A channel shows its newest meet-up; a new one can be planned only once the last has started or been canceled, which the database enforces (two people planning at once: the second is told someone got there first). Only the organizer or the club's owner can edit or cancel, and RSVPs close once it starts, so the "went" list is what people said beforehand. RSVPs follow the same rule as reactions: one row per person, shown the moment you press, broadcast only on the channel's own topic, so a private channel's meet-up and who's going never reach a non-member, including in the club switcher.
- **Presence:** each club has one Supabase Presence topic, joined only by its members. Every open tab reports whether it's in use; someone is online if any of their tabs is, away once every tab has gone five minutes without a key press, pointer or scroll, and back online on the next one. Going offline waits 30 seconds: when someone drops out of the topic, or our own connection drops, they keep their mark for that long and lose it only if they haven't been seen again, so a routine reconnect on either side never flashes anyone offline, and nobody stays "online" after a real drop. Away changes are rare, so they fit well inside Realtime's presence rate limit; typing goes over Broadcast, not Presence, for the same reason. Presence is never posted into the conversation or announced: it's in each person's accessible name ("Fran Whitlock, away").
- **Search:** Postgres full-text search over a club's messages, behind one database function that runs as the person searching, so row-level security decides what can be found: a private channel's messages and a DM's are found only by their members, with no second set of rules to keep in step. Every word of the query has to be in the message, and words match from their start, so results arrive as you type (after a 180ms pause, with late answers to an old query dropped). Mentions are stored as ids, so they're stripped before indexing (searching "run" can't match a channel's id) and a member's name finds the messages that mention them. Channel names in mentions aren't searched, so a private channel's name can't be discovered that way. Guests get the same rule run over the messages their tab holds. A result opens in context through the address (`?m=<message id>`): the channel loads back to that message if it's older than what's on screen, scrolls it to the middle, focuses it and marks it briefly; a reply opens its thread and is found there. Loading back page by page keeps the conversation continuous, at the cost of being slow for a message thousands of messages old.
- **Photos:** a message can carry one photo. The browser resizes it to 2048px on its longest side before uploading (free storage doesn't resize, and a phone photo is far bigger than a conversation needs), then sends it straight to Supabase Storage through a signed upload address, so it never passes through the app's own server and its 4.5 MB body limit. The upload uses `XMLHttpRequest` because `fetch` can't report progress. It starts the moment the photo is attached, so it's usually finished before the words are written; Send waits for it, and removing the photo deletes the file. The limit is 10 MB, stated on the attach button and in the error. The bucket is private. A file lives under its channel's folder, storage's own policies let only people who can see that channel read it, and it's shown through signed addresses that last an hour and are asked for again when one runs out. The database also checks that a message's photo is a file its sender uploaded to that same channel, so a message can't point at a private channel's photo. Each message stores the photo's width and height, so its space is held before it loads, and the sender's description; without one the photo is called "Photo from Dele". Guests' photos never leave their tab. A deleted channel's files are not yet cleaned out of storage.
- **Link previews:** web addresses in a message are links, and the first gets a card. The message sends as usual; the browser then tells the app's server only the message's id, and the server reads the address from the message itself, as its author. So nobody can make the server fetch an address they didn't post, or change what someone else's message shows. The page is fetched after the response (`after()`), on the Node.js runtime, with the checks in `src/lib/preview/fetch-page.ts`: only http and https on their standard ports, every address a name resolves to must be public (`ipaddr.js`, with IPv4-mapped and IPv4-compatible addresses handled), the connection goes to the address that was checked, redirects are followed by hand (three at most) with the same checks, and it gives up after five seconds, a megabyte (counted after unpacking) or anything that isn't HTML. The preview is saved on the message with the server's secret key, which is what sends it to everyone in the channel; members can't write that column, so a preview always says what the page said. Pages are cached by address for a week, pages with nothing to show for an hour, and one person can cause 30 fetches an hour. Preview images load from the page's own server (https only, no referrer, lazily): copying them would mean storing other people's images and fetching far bigger files, and the cost is that the image's host sees a visit, though not from where. A guest's links stay plain links, because nothing a guest types reaches the server. Without `SUPABASE_SECRET_KEY` set, everyone's do.
- **The landing page:** one server-rendered page with no client code of its own. The picture of the app in the hero is drawn in HTML with the same tokens as the real thing, not a screenshot, so there is nothing to download before the first screen and it can't go out of date in a different way from the app. "Try as guest" is the primary action and goes straight to `/guest`.
- **Guest mode:** the whole script plays (everything but the agent's part), on a clock that only runs while the tab is showing, so a guest who looks away comes back to where they left it. A strip above the app says it's a guest view and that nothing is saved, on every screen size; it never interrupts.
- **Performance:** generated avatars are drawn by the server (`/avatars/<seed>`, cached for good) instead of in the browser, which took DiceBear's 117 KB (compressed) and its drawing time off every page. The sample photos are asked for at the size a message shows them, and the guest page starts fetching its data and the photo a guest lands on before the app's code arrives. Lighthouse on a local production build (mobile): landing 98 / 100 / 100, guest 89 / 100 / 100 for performance, accessibility and best practices. The deployed numbers are the ones that count.
- **Keeping the link alive:** Supabase pauses a free project after a week without activity. A Vercel cron calls `/api/ping` once a day with a secret; the route runs a real query (it clears link preview cache entries older than 30 days), so the database counts it as activity. Nothing else in the stack sleeps: there is no separate real-time server.
- **Message actions without hover:** with a mouse, a small bar floats over the message under the pointer. With a keyboard, Tab from a message reaches the same bar, and Enter opens the message's actions. On a touch screen, press and hold opens them as a bottom sheet: quick reactions, who reacted, and copy. Scrolling or drifting cancels the press, so it never opens by accident.
- **Privacy:** how a private channel stays private in the database, the API, search, mentions, unread counts and real-time subscriptions
- **Read state and unread counts:**
- **Meet-up times:** how they're stored so "tonight" and the countdown are right for everyone
- **Guest mode:** how the script enters the same pipeline as real events, and how guests are kept away from the real database (frontend-only: your simulated server, and how #committee is stripped from the build)
- **Link previews:** how your server refuses addresses on its own network, and what it caches
- **What I tried to break:** for example, reading a private channel as a non-member through the API or a real-time subscription

---

## Development Journey

### Initial Approach vs. Final

<!-- What was your initial plan? What changed as you built? Were there any pivots? -->

### Decisions Reconsidered

<!-- What seemed right at first but needed rethinking? Why did you change course? -->

### What Surprised Me

<!-- What was harder than expected? Easier? What didn't you anticipate? -->

### Session Breakdown

<!-- How did you structure your working sessions? What did you accomplish in each? Add rows for however many sessions you worked across. -->

| Session | Focus | What I Accomplished |
|---------|-------|-------------------|
| 1 | | |
| 2 | | |
| 3 | | |

---

## AI Collaboration Reflection

<!-- This section documents how you worked with AI throughout the project. -->

### How I Used AI

<!-- What was AI most helpful for? Where did you rely on your own judgment? -->

### What Worked Well

<!-- Which prompting strategies or collaboration patterns produced the best results? -->

### What I Learned

<!-- How did your approach to AI collaboration evolve across sessions? What would you do differently next time? -->

### Where I Pushed Back

<!-- Were there moments where AI suggestions weren't right? How did you identify and correct course? -->

---

## Differentiators

### Chosen Differentiator(s)

<!-- Which differentiator(s) did you pick from the spec? -->

**1. Club Themes & Dark Mode**

**Why I chose this:**

**How it enhances the product:** A club's colors are how you know where you are, so a club should be able to wear its own. An owner can pick any two colors, and the app won't let a choice make the club hard to read for anyone in it. Dark mode works for every club, curated or custom.

**Implementation highlights:**

- **One derivation, two places.** Every club token is derived from two colors in CSS (`starter/tokens.css`). `src/lib/chat/theme.ts` does the same derivation in JavaScript (sRGB to OKLCH and back), so it can measure WCAG contrast for every place the two colors carry text or mark a control: 9 pairings in light, and the 4 that differ in dark.
- **Failing colors are explained, then fixed.** Each failure says what it is ("White text on the main color: 1.2:1, and it needs 4.5:1"), and what to change. "Use the nearest colors that work" keeps each hue and moves its lightness the shortest distance to a pass. Saving is blocked until everything passes.
- **Live preview in both modes.** The editor shows the channel list, the meet-up, a message and a button in light and dark side by side, by setting every token on the preview itself.
- **Checked again on display.** The database only checks a custom color is well-formed hex (`set_club_colors`, owner only). Whatever is stored goes through the same check when shown, so a pair saved some other way still renders readable.
- **No flash.** A small inline script sets `data-theme` on `<html>` before the first paint, from the choice remembered on the device or else the system setting, and follows the system as it changes. Club colors come with the club data as inline custom properties, so switching clubs re-themes in the same frame.
- **Guests can try it.** The palette button in a club's header opens the editor in guest mode; the theme applies in that tab only.

**What I learned:**

<!-- Repeat for second differentiator if applicable -->

---

## Self-Assessment

Rate your implementation honestly. This self-awareness is part of the portfolio artifact. Score against the challenge README's "What Good Looks Like": 1 to 2 is Adequate, 3 to 4 is Good and 5 is Excellent. For Performance, use the targets in the technical requirements.

| Category | Rating | Notes |
|----------|--------|-------|
| **Works for real users**: Deployed, functional end-to-end | /5 | |
| **Real-time experience**: Messages, presence, and typing feel instant and reliable | /5 | |
| **Design-it-yourself features**: Quality and thoughtfulness of threading, navigation and notification solutions | /5 | |
| **Design quality**: Typography, spacing, visual hierarchy, polish | /5 | |
| **Responsive design**: Fully functional and well-designed across devices | /5 | |
| **Performance**: Fast load, smooth scrolling, efficient real-time updates | /5 | |
| **Accessibility**: Keyboard nav, screen reader support, contrast, real-time announcements | /5 | |
| **Edge case handling**: Empty states, errors, disconnection, loading, large channels | /5 | |
| **Code quality**: Clean, maintainable, well-structured | /5 | |
| **Landing page**: Compelling, communicates value, visually polished | /5 | |
| **Guest experience**: Feels alive within seconds, realistic conversations, full features | /5 | |

### Lighthouse Scores

<!-- Run Lighthouse on your deployed landing page and guest URL, and record both -->

| Category | Landing page | Guest URL |
|----------|--------------|-----------|
| Performance | | |
| Accessibility | | |
| Best Practices | | |

### Accessibility Testing

<!-- What did you test, and with what? -->

- **Keyboard only:**
- **Screen reader (which one):**
- **Phone screen reader (VoiceOver or TalkBack):**
- **200% zoom and 320px wide:**
- **Reduced motion:**
- **Automated audit (which tool):**

### Strengths

<!-- What are you most proud of in this project? -->

### Areas for Improvement

<!-- What would you improve with more time? Be specific. -->

---

## Real Use

<!-- Optional, full-stack only. If you ran it with a real group: who, for how long, what they used, what confused them, what broke, and what you changed because of it. -->

---

## Known Limitations

<!-- What doesn't work perfectly? What's missing? What would you add in a v2? -->

- **Messages can't be edited or deleted** once sent (a Stretch feature). Neither can a photo be removed from a sent message.
- **One photo per message**, and no other kinds of file.
- **A deleted channel's photos stay in storage.** The rows go; the files aren't cleaned up yet.
- **Link previews need the server's secret key.** Without `SUPABASE_SECRET_KEY` every link stays a plain link. A guest's links are always plain. Preview images load from the page's own server, so that server sees a visit.
- **Search finds messages that mention a person by name, not messages a person wrote,** and doesn't search channel names inside mentions.
- **Direct messages have no notification setting,** and there are no quiet hours.
- **No push or email notifications:** unread counts and badges only, while the app is open.
- **Light mode only.** The tokens include a dark starting point that isn't switched on.
- **The database ping runs once a day** (Vercel's free cron), which is enough to stop Supabase pausing but tells me nothing in between.

---

## Running Locally

```bash
# Clone the repo
git clone https://github.com/sarahabuteen/group-chat-app.git
cd group-chat-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in your credentials

# Create the database (once): link your Supabase project, then
npx supabase db push --remote

# Run the development server
npm run dev
```

### Supabase Setup

In the Supabase dashboard, under Authentication:

- **URL Configuration:** set the Site URL to where the app is deployed, and add both `http://localhost:3000/auth/confirm` and `https://<your-domain>/auth/confirm` to the Redirect URLs. Emailed links (password reset, sign-up confirmation) are refused without them.
- **Emails (SMTP):** connect an email sender. Supabase's built-in one only emails your own project's team and is tightly rate-limited, so password reset won't reach anyone else until you do. Gmail's SMTP server with an app password is a free option.
- Then turn email confirmation back on if you want it, now that confirmation emails can be delivered.

### Environment Variables

| Variable | Description |
|----------|------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project's URL. Public. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Its publishable key. Public by design: row-level security protects the data. |
| `SUPABASE_SECRET_KEY` | Its secret key. Server only, never in the browser. Used to save link previews and for the daily ping; without it, links stay plain links. |
| `CRON_SECRET` | Any long random string. Vercel sends it with the daily ping (`vercel.json`), so nobody else can call `/api/ping`. |

Set all four in Vercel's project settings too.

---

## Acknowledgments

Built as a [Frontend Mentor Product Challenge](https://www.frontendmentor.io).
