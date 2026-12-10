import type { Channel, Message, Profile } from "./types";

// Search works on a message as it reads, not as it's stored: mentions are
// tokens (<@profile id>, <#channel id>), and searching the raw text would
// match the ids inside them.

export const SEARCH_LIMIT = 30;
const MAX_WORDS = 8;
const EXCERPT = 180;
const LEAD = 50;
const TOKEN = /(<[@#][0-9a-zA-Z_-]+>)/;
const LETTER = /[\p{L}\p{N}]/u;

// A message as plain text: mentions by name, and nothing of a channel this
// person can't see.
export function plainBody(
  body: string,
  profiles: Record<string, Profile>,
  channels: Channel[],
) {
  return body
    .split(TOKEN)
    .map((part) => {
      if (!TOKEN.test(part)) return part;
      const id = part.slice(2, -1);
      if (part[1] === "@")
        return `@${profiles[id]?.displayName ?? "former member"}`;
      const channel = channels.find((c) => c.id === id);
      return channel && !channel.isDm ? `#${channel.name}` : "private channel";
    })
    .join("");
}

// The words of a query, the way the database splits them.
export function searchWords(query: string) {
  return query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, MAX_WORDS);
}

// Where words start in a text: each match is a word that begins with one
// of the search words.
function hits(text: string, words: string[]) {
  const lower = text.toLowerCase();
  const found: { start: number; end: number; word: string }[] = [];
  for (const word of words) {
    let at = lower.indexOf(word);
    while (at !== -1) {
      if (at === 0 || !LETTER.test(lower[at - 1]))
        found.push({ start: at, end: at + word.length, word });
      at = lower.indexOf(word, at + 1);
    }
  }
  return found.sort((a, b) => a.start - b.start || b.end - a.end);
}

// Whether a text contains every search word, at the start of a word.
export function matchesSearch(text: string, words: string[]) {
  if (words.length === 0) return false;
  const found = new Set(hits(text, words).map((hit) => hit.word));
  return words.every((word) => found.has(word));
}

// A stretch of the text around its first match, cut into plain and matched
// pieces for highlighting.
export function searchExcerpt(text: string, words: string[]) {
  const flat = text.replace(/\s+/g, " ").trim();
  const first = hits(flat, words)[0]?.start ?? 0;
  let from = Math.max(0, first - LEAD);
  // Start on a word, not in the middle of one.
  if (from > 0) from = flat.indexOf(" ", from) + 1 || from;
  const cut = flat.slice(from, from + EXCERPT);
  const shown =
    (from > 0 ? "…" : "") + cut + (from + EXCERPT < flat.length ? "…" : "");

  const parts: { text: string; match: boolean }[] = [];
  let at = 0;
  for (const hit of hits(shown, words)) {
    if (hit.start < at) continue;
    if (hit.start > at)
      parts.push({ text: shown.slice(at, hit.start), match: false });
    parts.push({ text: shown.slice(hit.start, hit.end), match: true });
    at = hit.end;
  }
  if (at < shown.length) parts.push({ text: shown.slice(at), match: false });
  return parts;
}

// What the guest source runs in place of the database's search: the same
// rule, over the messages it holds.
export function searchLocally(
  messages: Message[],
  query: string,
  profiles: Record<string, Profile>,
  channels: Channel[],
) {
  const words = searchWords(query);
  return messages
    .filter(
      (m) =>
        !m.status &&
        matchesSearch(plainBody(m.body, profiles, channels), words),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, SEARCH_LIMIT);
}
