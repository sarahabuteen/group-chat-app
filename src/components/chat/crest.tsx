import {
  Bike,
  BookOpen,
  Camera,
  Clapperboard,
  Dices,
  Footprints,
  Gamepad2,
  Mountain,
  Music,
  Palette,
  Users,
  Utensils,
  Volleyball,
  type LucideProps,
} from "lucide-react";

// The ids are listed, with their names, in src/lib/chat/clubs.ts.
const crests = {
  run: Footprints,
  bike: Bike,
  hike: Mountain,
  ball: Volleyball,
  game: Gamepad2,
  dice: Dices,
  book: BookOpen,
  film: Clapperboard,
  music: Music,
  food: Utensils,
  camera: Camera,
  art: Palette,
};

// DESIGN.md, Icons: crests are line icons at a heavier 2.25px stroke.
export function Crest({ crest, ...props }: { crest: string } & LucideProps) {
  const Icon = crests[crest as keyof typeof crests] ?? Users;
  return <Icon strokeWidth={2.25} aria-hidden="true" {...props} />;
}
