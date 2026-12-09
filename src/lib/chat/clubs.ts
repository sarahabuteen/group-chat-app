// The curated color pairs a club can pick (DESIGN.md, Curated pairs). The
// colors themselves are in starter/tokens.css, under [data-club="<id>"],
// and in the database (supabase/migrations, private.color_pair): keep the
// three in step.
export const PAIRS = [
  { id: "towpath", name: "Towpath" },
  { id: "slate", name: "Slate" },
  { id: "oxblood", name: "Oxblood" },
  { id: "petrol", name: "Petrol" },
  { id: "plum", name: "Plum" },
  { id: "midnight", name: "Midnight" },
  { id: "lagoon", name: "Lagoon" },
  { id: "cocoa", name: "Cocoa" },
] as const;

// The crests a club can pick, with what each is called. The icons are in
// src/components/chat/crest.tsx, and the database checks the ids too.
export const CRESTS = [
  { id: "run", name: "Running" },
  { id: "bike", name: "Cycling" },
  { id: "hike", name: "Hiking" },
  { id: "ball", name: "Ball games" },
  { id: "game", name: "Gaming" },
  { id: "dice", name: "Board games" },
  { id: "book", name: "Books" },
  { id: "film", name: "Film" },
  { id: "music", name: "Music" },
  { id: "food", name: "Food" },
  { id: "camera", name: "Photography" },
  { id: "art", name: "Art" },
] as const;

export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 200;
