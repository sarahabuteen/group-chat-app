import type { LinkPreview } from "@/lib/chat/types";

// Reading a page's own account of itself: its Open Graph tags, then its
// title and description. No HTML parser: the tags wanted are few, and a
// megabyte of someone else's markup is better not handed to one.

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  middot: "·",
  bull: "•",
  copy: "©",
  reg: "®",
  trade: "™",
  deg: "°",
  pound: "£",
  euro: "€",
  eacute: "é",
  egrave: "è",
  agrave: "à",
  aacute: "á",
  uuml: "ü",
  ouml: "ö",
  auml: "ä",
  ntilde: "ñ",
  ccedil: "ç",
};

function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (whole, name) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? whole;
    const code =
      name[1].toLowerCase() === "x"
        ? parseInt(name.slice(2), 16)
        : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)
      ? String.fromCodePoint(code)
      : "";
  });
}

// One line of plain text, no longer than it's any use showing.
function clean(value: string | undefined, max: number) {
  if (!value) return null;
  const text = decodeEntities(value)
    // Control characters, and the ones that reorder or hide text.
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const ATTRIBUTE = /([^\s"'=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

// The page's meta tags by name, the first of each.
function metaTags(html: string) {
  const tags = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = new Map<string, string>();
    for (const [, name, double, single, bare] of tag.matchAll(ATTRIBUTE))
      attributes.set(name.toLowerCase(), double ?? single ?? bare ?? "");
    const name = (attributes.get("property") ?? attributes.get("name"))
      ?.trim()
      .toLowerCase();
    const content = attributes.get("content");
    if (name && content && !tags.has(name)) tags.set(name, content);
  }
  return tags;
}

function decode(html: Buffer, charset: string | null) {
  // The page can name its own encoding, near the top.
  const declared =
    charset ??
    html
      .subarray(0, 2048)
      .toString("latin1")
      .match(/<meta[^>]+charset\s*=\s*["']?([\w-]+)/i)?.[1] ??
    "utf-8";
  try {
    return new TextDecoder(declared).decode(html);
  } catch {
    return new TextDecoder().decode(html);
  }
}

const dimension = (value: string | undefined) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number <= 20000
    ? number
    : null;
};

// What to show for a link, or null when the page offers no title.
// `link` is the address as it was posted, which is where the card goes;
// `page` is where the fetch ended up, which relative addresses are read
// against.
export function parsePreview(
  link: string,
  page: URL,
  body: Buffer,
  charset: string | null,
): LinkPreview | null {
  const html = decode(body, charset)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1\s*>/gi, "");
  const tags = metaTags(html);

  const title = clean(
    tags.get("og:title") ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],
    200,
  );
  if (!title) return null;

  // Only an image that loads over https, wherever the page put it.
  let image: LinkPreview["image"] = null;
  const source = clean(
    tags.get("og:image:secure_url") ?? tags.get("og:image"),
    2000,
  );
  if (source && URL.canParse(source, page)) {
    const url = new URL(source, page);
    if (url.protocol === "https:" && url.href.length <= 2000)
      image = {
        url: url.href,
        width: dimension(tags.get("og:image:width")),
        height: dimension(tags.get("og:image:height")),
      };
  }

  return {
    url: link,
    title,
    description: clean(
      tags.get("og:description") ?? tags.get("description"),
      300,
    ),
    siteName:
      clean(tags.get("og:site_name"), 80) ??
      page.hostname.replace(/^www\./, ""),
    image,
  };
}
