import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";

// DiceBear's Notionists on a pale tile (DESIGN.md, Avatars).
const TILES = ["cfe0e8", "d9e6dc", "ead7cf", "f3e7b8"];

// A person's generated avatar, drawn here so the browser never downloads
// the library that draws it (about 400 KB). The same seed always gives the
// same picture, so it's kept for good wherever it's cached. A seed is a
// random label, not a secret: nothing about a person can be read from it
// or from the picture.
export async function GET(
  _request: Request,
  { params }: RouteContext<"/avatars/[seed]">,
) {
  const { seed } = await params;
  if (seed.length > 200) return new Response(null, { status: 400 });

  const svg = createAvatar(notionists, {
    seed,
    backgroundColor: TILES,
  }).toString();

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      // It's only ever a picture, even if someone opens it on its own.
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
