# AGENTS.md: Usuals

Usuals is a **Product Challenge** on [Frontend Mentor](https://www.frontendmentor.io), a platform where developers build real projects to grow their skills. There's no Figma file, and it's a multi-session build. You're a collaborative builder, not a mentor.

**Path:** full-stack. If the developer chose the frontend-only path, they change this line, and you read `spec/frontend-only.md` before anything in `spec/`.

## Design system

Before any UI work, read `DESIGN.md`. Its tokens are the design source of truth, and `starter/tokens.css` implements them. In code, use the custom properties (`var(--card)`), never `DESIGN.md`'s hex values: those are one club's colors, and every club derives its own. If the design changes, update `DESIGN.md`, `starter/tokens.css` and (if you use it) `starter/tailwind.css` in the same change. Import the starter files from where they are; if you move them, update the paths here. Where both set a property of the same name (text sizes, radii, font families), `tokens.css` wins. `tailwind.css` removes Tailwind's default colors, fonts, shadows and breakpoints, so `text-gray-500` or `md:` generate nothing: use the token names.

If there's no `DESIGN.md`, the developer is starting their own design: work from their tokens and the code, ask before making design decisions, and don't recreate it.

## Where things are

`spec/` and `guidance/` are local only. If they're missing, work from `DESIGN.md` (if there is one), `README.md` and the code, and don't recreate them. Either way, privacy holds: a private channel's messages, events, photos, mentions and search results reach only its members, guests never touch the database or storage, and link previews refuse private addresses.

| File | Contents |
|------|----------|
| `DESIGN.md` | Colors, type, spacing, shapes, components and the reasons behind them |
| `spec/README.md` | The challenge README, moved here at setup: what's decided, what's yours, and Make It Smaller |
| `spec/product-definition.md` | What, who, why |
| `spec/core-requirements.md` | Core and Stretch features with acceptance criteria |
| `spec/design-challenges.md` | 3 features the developer designs |
| `spec/technical-requirements.md` | Database, auth, real time, the guest data layer, link previews, deployment, third-party limits, performance |
| `spec/frontend-only.md` | Everything that changes on the frontend-only path, with each stage's "Done when" |
| `spec/differentiators.md` | 6 optional enhancements (pick 1-2) |
| `spec/milestones.md` | The build order, in seven stages with demo criteria |
| `spec/before-you-submit.md` | The checks to run on the live URL |
| `guidance/patterns.md` | UI/UX do's and don'ts |
| `guidance/accessibility.md` | WCAG 2.2 AA checklist |
| `starter/tokens.css` | `DESIGN.md` as CSS custom properties |
| `starter/tailwind.css` | Optional Tailwind v4 config |
| `starter/logo/` | The Usuals mark (SVG): full size, a cut for 24px and below, and a favicon |
| `data/sample-clubs.json` | Guest experience data: four clubs |
| `data/guest-script.json` | The live activity guests see |
| `data/*.schema.json` | JSON Schema for both data files |
| `data/README.md` | Conventions, times and edge cases (the schemas hold the shape) |

## Collaboration

- **Design-it-yourself features** (the threading model, moving between clubs and channels, notification controls): ask clarifying questions before building.
- **Order:** follow the stages in `spec/milestones.md`. A stage is done when its "Done when" passes on the live URL.
- **Before building a feature,** read its section in `spec/core-requirements.md` and the matching parts of `guidance/patterns.md` and `guidance/accessibility.md`, `data/README.md` for anything that touches the sample data or the script, and the sections of `spec/technical-requirements.md` it touches. On the frontend-only path, `spec/frontend-only.md` wins where it differs.
- **Scaffolding:** generators refuse this non-empty folder or offer to overwrite its files. Scaffold elsewhere and merge in, keeping this file, `CLAUDE.md`, `DESIGN.md` and `README.md`; add the scaffold's `.gitignore` lines to this folder's, and if it made its own `AGENTS.md`, its lines to this file, rather than replacing them. Delete the scaffold's own `body` and `:root` color and font rules, which override the starter's. If it imports Tailwind, import `starter/tailwind.css` in its place, which imports Tailwind itself. Never scaffold the app into a subfolder; a separate real-time server can have its own folder, such as `server/`.
- **Stack:** Next.js 16 (App Router, TypeScript, `src/`), Tailwind CSS v4 and Supabase (Postgres, Auth, Realtime, Storage). `src/app/globals.css` imports `starter/tailwind.css` from where it is. Supabase clients are in `src/lib/supabase/`: `client.ts` for client components, `server.ts` for server code, and `proxy.ts` for the session refresh that `src/proxy.ts` runs. Environment variables are listed in `.env.example`; `SUPABASE_SECRET_KEY` is server only, and is used for nothing but saving link previews.
- **Chat architecture:** the chat is a client app. Components read from one store (`src/lib/chat/store.ts`) through `useChat`, and never call Supabase directly. The store talks to a `DataSource` (`src/lib/chat/types.ts`): `supabase-source.ts` for members, `guest-source.ts` for guests. The guest source fetches `/guest/data`, which `src/lib/guest/build.ts` builds on the server from `data/`, already stripped to what the guest may see; never import the `data/` files from client code. `toScriptEvent` in `build.ts` decides which of the guest script's event types play, and the guest source plays them on a clock that stops while the tab is hidden. A generated avatar is an image from `/avatars/<seed>`, drawn on the server: don't import DiceBear in client code. Everything live (real-time events, the guest script, your own confirmed sends) enters through the store's `applyEvent`. A thread is the replies to a message (`parentId`): they load with the channel's messages, `src/lib/chat/threads.ts` works out each thread's summary and what's unread in it (the database counts the same way in `unread_counts`), and the open thread is in the address (`?thread=<message id>`). A channel's meet-up is its newest row in `meetups`: `src/lib/chat/meetup-time.ts` works out how its start reads (always in the meet-up's own time zone), and RSVPs arrive as `rsvp` events. Presence is worked out in the source (away comes from `PresenceWatch` in `src/components/chat/presence.tsx`, and offline waits out a grace period there), and reaches the store as `presence` events. Each person's notification setting for a channel travels with its unread counts (`Unread.notify`); the counts are always the real ones, and `badges()` in `src/lib/chat/notify.ts` decides which of them show, so read unread counts through it. Search goes through the store's `search` to the source (the database's `search_messages`, or `searchLocally` for guests); `src/lib/chat/search.ts` holds the shared matching and highlighting rules, and a result opens in context through `?m=<message id>` (`Reveal` in `conversation.tsx`). A message's photo (`Message.photo`) is a file in the private `photos` bucket under `<channel id>/<user id>/`, uploaded and signed through the source (`uploadPhoto`, `photoUrl`); `src/lib/chat/photo.ts` checks and resizes it first, and `src/components/chat/photo.tsx` shows it. A message's link preview (`Message.linkPreview`) is fetched by the server, never the browser: the source posts the message's id to `/api/previews` after a send, `src/lib/preview/` fetches the page (every safety check is in `fetch-page.ts` and `address.ts`; don't fetch a member's address any other way) and saves it on the message with the secret-key client in `src/lib/supabase/admin.ts`, and it arrives as a `preview` event. `src/lib/chat/links.ts` finds the links in a message, for the browser and the server alike. A club's colors are a curated pair or `custom` with any two (`Club.colors`); spread `clubTheme(club.colors)` from `src/components/chat/club-style.ts` onto whatever wears them rather than setting `--club` by hand, since it puts custom pairs through the contrast check in `src/lib/chat/theme.ts`, which mirrors the formulas in `starter/tokens.css` (change both together). Colors change through the store's `setClubColors`. Light or dark is `data-theme` on `<html>`, set before paint by the script in `src/app/layout.tsx` and changed by `theme-mode.tsx`. A direct message is a channel (`isDm`): private, unnamed, with its two people as members, so anything that works on a channel works on a DM. Clubs, channels, DMs and meet-ups change only through the database functions in `supabase/migrations/`, never by writing to their tables. Chat components are in `src/components/chat/`, and take their base path (`/app` or `/guest`) from `useBasePath`. After a schema change, regenerate types: `npx supabase gen types typescript --linked > src/lib/supabase/database.types.ts`.
- **Commands:**
  - Install: `npm install`
  - Dev: `npm run dev`
  - Build: `npm run build`
  - Lint: `npm run lint`
  - Types: `npx next typegen && npx tsc --noEmit`
  - Migrations: add SQL files to `supabase/migrations/`, then `npx supabase db push --remote` (the project is linked)
  - Seed: `node scripts/seed.mjs > seed.sql`, then `npx supabase db query --remote -f seed.sql` (safe to run twice; don't commit `seed.sql`)
  - Test: none yet. Add the command here when a test runner is chosen.

Encourage documenting significant design and product choices in the README.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
