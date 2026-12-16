// A club's theme from any two colors.
//
// starter/tokens.css derives a whole palette from a club color and an
// accent, in CSS. Only the curated pairs are known to come out readable,
// so this file does the same derivation in JavaScript, measures the
// contrast of every place the two colors meet text or a control, and can
// move a failing color to the nearest one that passes. Keep the formulas
// here in step with tokens.css.

export type Colors = { club: string; accent: string };
export type Mode = "light" | "dark";

type Rgb = [number, number, number];
type Lch = { l: number; c: number; h: number };

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (value: string) => HEX.test(value);

function toRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const toLinear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const fromLinear = (v: number) =>
  v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;

// sRGB to OKLCH and back (Björn Ottosson's OKLab), which is the space the
// CSS formulas work in.
function toLch(rgb: Rgb): Lch {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: Math.atan2(B, A) };
}

// Colors outside what a screen can show are clipped, as browsers do.
function fromLch({ l, c, h }: Lch): Rgb {
  const A = c * Math.cos(h);
  const B = c * Math.sin(h);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ].map((v) => Math.min(1, Math.max(0, fromLinear(v)))) as Rgb;
}

const toHex = (rgb: Rgb) =>
  `#${rgb
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

// WCAG 2's contrast ratio, from 1 (the same) to 21 (black on white).
function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: Rgb, b: Rgb) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const WHITE: Rgb = [1, 1, 1];

// The tokens that a club's two colors decide, as tokens.css derives them.
function derive(club: Lch, accent: Rgb, mode: Mode) {
  const { l, c, h } = club;
  const tint = (lightness: number, chroma: number) =>
    fromLch({ l: lightness, c: chroma, h });
  const dark = mode === "dark";
  const warm = toLch(accent);
  return {
    rule: dark
      ? tint(0.31, Math.min(c * 0.25, 0.02))
      : tint(0.925, Math.min(c * 0.2, 0.012)),
    ruleStrong: tint(dark ? 0.4 : 0.87, Math.min(c * 0.3, 0.03)),
    ink: dark ? tint(0.95, 0.01) : tint(0.22, 0.02),
    ink2: dark ? tint(0.8, 0.015) : tint(0.42, 0.02),
    mention: fromLch({
      l: dark ? 0.34 : 0.945,
      c: dark ? Math.min(warm.c * 0.45, 0.08) : Math.min(warm.c * 0.35, 0.07),
      h: warm.h,
    }),
    club: fromLch(club),
    accent,
    ground: dark ? tint(0.21, Math.min(c * 0.2, 0.016)) : WHITE,
    card: dark
      ? tint(0.26, Math.min(c * 0.25, 0.02))
      : tint(0.965, Math.min(c * 0.18, 0.014)),
    ruleControl: tint(dark ? 0.58 : 0.6, Math.min(c * 0.3, 0.03)),
    ink3: dark ? tint(0.7, 0.015) : tint(0.5, 0.018),
    clubInk: dark ? tint(0.8, Math.min(c * 1.4, 0.12)) : fromLch(club),
    clubDeep: tint(l - 0.045, c),
    clubActive: tint(l + 0.06, c * 1.05),
    onClub: WHITE,
    onClubMuted: tint(0.86, Math.min(c * 0.45, 0.06)),
    onAccent: tint(0.22, 0.02),
  };
}

// Every club token as a CSS variable, for one mode. Set on an element,
// these show a theme in a mode the page itself isn't in: the editor's
// preview uses them to show light and dark side by side.
export function themeVars(colors: Colors, mode: Mode) {
  const t = derive(toLch(toRgb(colors.club)), toRgb(colors.accent), mode);
  const names: Record<keyof typeof t, string> = {
    club: "--club",
    accent: "--accent",
    ground: "--ground",
    card: "--card",
    rule: "--rule",
    ruleStrong: "--rule-strong",
    ruleControl: "--rule-control",
    ink: "--ink",
    ink2: "--ink-2",
    ink3: "--ink-3",
    clubInk: "--club-ink",
    clubDeep: "--club-deep",
    clubActive: "--club-active",
    onClub: "--on-club",
    onClubMuted: "--on-club-muted",
    onAccent: "--on-accent",
    mention: "--mention",
  };
  return Object.fromEntries(
    (Object.keys(names) as (keyof typeof t)[]).map((key) => [
      names[key],
      toHex(t[key]),
    ]),
  ) as Record<string, string>;
}

export type Check = {
  // Which of the two colors to change when it fails.
  blames: "club" | "accent" | "both";
  // What the pairing is, in words a club owner would use.
  what: string;
  // What to do about it.
  fix: string;
  ratio: number;
  needs: number;
  passes: boolean;
  mode: Mode;
};

// Every place the two colors carry text or mark a control (DESIGN.md,
// Curated pairs), measured in one mode.
function checksIn(colors: Colors, mode: Mode): Check[] {
  const t = derive(toLch(toRgb(colors.club)), toRgb(colors.accent), mode);
  const check = (
    blames: Check["blames"],
    what: string,
    fix: string,
    foreground: Rgb,
    background: Rgb,
    needs: number,
  ): Check => {
    const ratio = contrast(foreground, background);
    // Rounded the way it's shown, so "4.5" never reads as failing 4.5.
    return {
      blames,
      what,
      fix,
      ratio,
      needs,
      passes: Math.round(ratio * 100) / 100 >= needs,
      mode,
    };
  };
  const darker = "Make the main color darker.";
  return [
    check(
      "club",
      "White text on the main color",
      darker,
      t.onClub,
      t.clubActive,
      4.5,
    ),
    check(
      "club",
      "Quieter text on the main color",
      darker,
      t.onClubMuted,
      t.club,
      4.5,
    ),
    check(
      "club",
      "Quieter text on the darker shade of the main color",
      "Make the main color darker, but not black.",
      t.onClubMuted,
      t.clubDeep,
      4.5,
    ),
    check(
      "club",
      "The main color as text and outlines on the page",
      darker,
      t.clubInk,
      t.ground,
      4.5,
    ),
    check(
      "club",
      "The main color as text on cards",
      darker,
      t.clubInk,
      t.card,
      4.5,
    ),
    check(
      "club",
      "Small grey text on cards",
      "Use a less vivid main color.",
      t.ink3,
      t.card,
      4.5,
    ),
    check(
      "club",
      "Field borders on the page",
      "Use a less vivid main color.",
      t.ruleControl,
      t.ground,
      3,
    ),
    check(
      "accent",
      "Dark text on the accent (unread counts)",
      "Make the accent lighter.",
      t.onAccent,
      t.accent,
      4.5,
    ),
    check(
      "both",
      "The accent on the main color (the crest, focus rings)",
      "Make the accent lighter, or the main color darker.",
      t.accent,
      t.club,
      3,
    ),
  ];
}

// The checks in both modes. A check that reads the same in both (anything
// on the club color, which doesn't change) is listed once.
export function checkTheme(colors: Colors): Check[] {
  const light = checksIn(colors, "light");
  const dark = checksIn(colors, "dark").filter(
    (check, index) => Math.abs(check.ratio - light[index].ratio) > 0.005,
  );
  return [...light, ...dark];
}

export const themePasses = (colors: Colors) =>
  isHex(colors.club) &&
  isHex(colors.accent) &&
  checkTheme(colors).every((check) => check.passes);

const passes = (colors: Colors, blames: Check["blames"][]) =>
  checkTheme(colors)
    .filter((check) => blames.includes(check.blames))
    .every((check) => check.passes);

// The lightness nearest to where a color started that makes it pass,
// keeping its hue and as much of its strength as there's room for.
function nearest(
  start: Lch,
  ok: (candidate: string) => boolean,
): string | null {
  for (const keep of [1, 0.85, 0.7, 0.5, 0.3, 0.15, 0]) {
    for (let step = 0; step <= 200; step++) {
      for (const direction of step === 0 ? [0] : [-1, 1]) {
        const l = start.l + direction * step * 0.005;
        if (l < 0.12 || l > 0.98) continue;
        const candidate = toHex(fromLch({ ...start, l, c: start.c * keep }));
        if (ok(candidate)) return candidate;
      }
    }
  }
  return null;
}

// The closest pair to the one picked that passes every check: the main
// color first, then an accent that works on it. A pair that already
// passes comes back unchanged.
export function nearestPassing(colors: Colors): Colors {
  if (!isHex(colors.club) || !isHex(colors.accent))
    return { club: "#1e4a36", accent: "#ffd60a" };
  if (themePasses(colors)) return colors;
  const club =
    nearest(toLch(toRgb(colors.club)), (candidate) =>
      passes({ club: candidate, accent: colors.accent }, ["club"]),
    ) ?? "#1e4a36";
  const accent =
    nearest(toLch(toRgb(colors.accent)), (candidate) =>
      passes({ club, accent: candidate }, ["accent", "both"]),
    ) ?? "#ffd60a";
  return { club, accent };
}

// A club's colors as they're safe to show. Curated pairs are known to
// pass. A custom pair is checked again here, whatever let it be saved,
// so no club can end up unreadable for the people in it.
const safe = new Map<string, Colors>();
export function safeColors(colors: Colors & { pair: string }): Colors {
  if (colors.pair !== "custom") return colors;
  const key = `${colors.club}/${colors.accent}`;
  let found = safe.get(key);
  if (!found) {
    found = nearestPassing(colors);
    safe.set(key, found);
  }
  return found;
}
