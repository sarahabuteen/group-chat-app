import { ChevronLeft } from "lucide-react";
import Link from "next/link";

// The header of a page inside a club that isn't a conversation: the club's
// bar with a way back on phones, a plain title from tablets up.
export function SubpageHeader({
  title,
  backHref,
  backLabel,
}: {
  title: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <header className="flex min-h-14 shrink-0 items-center gap-2 bg-club px-2 text-on-club tablet:min-h-0 tablet:border-b tablet:border-rule tablet:bg-ground tablet:px-6 tablet:py-4 tablet:text-ink desktop:px-8">
      <Link
        href={backHref}
        aria-label={backLabel}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm outline-offset-2 outline-accent focus-visible:outline-2 tablet:hidden"
      >
        <ChevronLeft size={24} strokeWidth={1.75} aria-hidden="true" />
      </Link>
      <h1 className="truncate font-display text-[1.5rem] leading-[1.3] font-bold tablet:text-[1.875rem] desktop:text-display-lg">
        {title}
      </h1>
    </header>
  );
}
