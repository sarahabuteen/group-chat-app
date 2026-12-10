import type { CSSProperties } from "react";
import { safeColors } from "@/lib/chat/theme";
import type { Club } from "@/lib/chat/types";

// What makes an element a club's: `data-club`, and its two colors, from
// which tokens.css derives the rest. A custom pair goes through the
// contrast check first, so a club can't be shown unreadable. Spread onto
// the club's container: <div {...clubTheme(club.colors)}>.
export function clubTheme(colors: Club["colors"]) {
  const { club, accent } = safeColors(colors);
  return {
    "data-club": colors.pair,
    style: { "--club": club, "--accent": accent } as CSSProperties,
  };
}
