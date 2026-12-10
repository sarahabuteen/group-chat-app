import type { LinkPreview } from "./types";

// A web address in a message: http or https, up to the next space.
const LINK = /https?:\/\/[^\s<>]+/g;
// What usually ends the sentence, not the address.
const TRAILING = /[.,!?:;'"]+$/;

export const LINK_MAX = 2000;

// Where the links in a piece of text are, without the punctuation after
// them. A closing bracket belongs to the address only if it opened inside.
export function findLinks(text: string) {
  const found: { start: number; end: number; url: string }[] = [];
  for (const match of text.matchAll(LINK)) {
    let raw = match[0];
    for (;;) {
      const trimmed = raw.replace(TRAILING, "");
      const unopened =
        trimmed.endsWith(")") &&
        trimmed.split("(").length < trimmed.split(")").length;
      const next = unopened ? trimmed.slice(0, -1) : trimmed;
      if (next === raw) break;
      raw = next;
    }
    if (!URL.canParse(raw)) continue;
    found.push({ start: match.index, end: match.index + raw.length, url: raw });
  }
  return found;
}

// The link a message is previewed by: its first, as an address the cache
// can be keyed on (no fragment, which never reaches the server anyway).
export function firstLink(body: string) {
  const link = findLinks(body)[0];
  if (!link) return null;
  const url = new URL(link.url);
  url.hash = "";
  return url.href.length <= LINK_MAX ? url.href : null;
}

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

const size = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;

// A stored preview, checked: it came from someone else's page, by way of
// the database, so nothing about its shape is taken on trust.
export function toLinkPreview(value: unknown): LinkPreview | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const url = text(raw.url, LINK_MAX);
  const title = text(raw.title, 300);
  if (!url || !title || !/^https?:\/\//.test(url)) return null;
  const image = (raw.image ?? null) as Record<string, unknown> | null;
  const imageUrl = image && text(image.url, LINK_MAX);
  return {
    url,
    title,
    description: text(raw.description, 500),
    siteName: text(raw.siteName, 100),
    image:
      imageUrl && imageUrl.startsWith("https://")
        ? {
            url: imageUrl,
            width: size(image.width),
            height: size(image.height),
          }
        : null,
  };
}
