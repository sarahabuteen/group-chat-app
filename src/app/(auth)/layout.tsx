import Link from "next/link";
import { UsualsMark } from "@/components/usuals-mark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col items-center gap-10 px-4 py-10 tablet:py-16">
      <Link
        href="/"
        className="flex items-baseline gap-[0.3125rem] font-display text-display-lg text-ink outline-offset-2 outline-club-ink focus-visible:outline-2"
      >
        <UsualsMark aria-hidden="true" className="h-[0.9em] w-[0.9em]" />
        usuals
      </Link>
      <main className="w-full max-w-sm">{children}</main>
    </div>
  );
}
