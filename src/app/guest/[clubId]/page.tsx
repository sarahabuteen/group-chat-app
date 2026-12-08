// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

// Shown beside the channel list from tablets up; on phones the list is the
// whole screen.
export default function ClubPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <p className="text-base text-ink-2">Pick a channel to start reading.</p>
    </main>
  );
}
