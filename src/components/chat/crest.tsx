import {
  BookOpen,
  Clapperboard,
  Footprints,
  Gamepad2,
  Users,
  type LucideProps,
} from "lucide-react";

const crests = {
  run: Footprints,
  game: Gamepad2,
  book: BookOpen,
  film: Clapperboard,
};

// DESIGN.md, Icons: crests are line icons at a heavier 2.25px stroke.
export function Crest({ crest, ...props }: { crest: string } & LucideProps) {
  const Icon = crests[crest as keyof typeof crests] ?? Users;
  return <Icon strokeWidth={2.25} aria-hidden="true" {...props} />;
}
