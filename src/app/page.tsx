import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { UsualsMark } from "@/components/usuals-mark";

// Placeholder until the landing page is built (stage 6 in spec/milestones.md).
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="flex items-baseline gap-[0.3125rem] font-display text-display-xl text-ink">
        <UsualsMark aria-hidden="true" className="h-[0.9em] w-[0.9em]" />
        usuals
      </h1>
      <p className="text-base text-ink-2">
        Where your club talks between meet-ups.
      </p>
      <div className="mt-4 flex gap-3">
        <Link href="/sign-up" className={buttonClass("primary")}>
          Sign up
        </Link>
        <Link href="/sign-in" className={buttonClass("secondary")}>
          Sign in
        </Link>
      </div>
    </main>
  );
}
