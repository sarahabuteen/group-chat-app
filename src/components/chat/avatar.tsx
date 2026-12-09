"use client";

import { useEffect, useState } from "react";

// DiceBear's Notionists on a pale tile (DESIGN.md, Avatars). The library is
// about 400 KB, so it loads on its own, after the page.
const TILES = ["cfe0e8", "d9e6dc", "ead7cf", "f3e7b8"];
const cache = new Map<string, string>();

async function draw(seed: string) {
  const [{ createAvatar }, notionists] = await Promise.all([
    import("@dicebear/core"),
    import("@dicebear/notionists"),
  ]);
  const uri = createAvatar(notionists, {
    seed,
    backgroundColor: TILES,
  }).toDataUri();
  cache.set(seed, uri);
  return uri;
}

// Decorative: the person's name is always beside it. Shows the picture
// they uploaded, or else the one generated from their seed.
export function Avatar({
  seed,
  url,
  className = "",
}: {
  seed: string;
  url?: string | null;
  className?: string;
}) {
  // Only counts what has been drawn; the picture itself lives in the cache.
  const [, setDrawn] = useState(0);
  const uri = url ?? cache.get(seed);

  useEffect(() => {
    if (url || cache.has(seed)) return;
    let current = true;
    void draw(seed).then(() => current && setDrawn((count) => count + 1));
    return () => {
      current = false;
    };
  }, [seed, url]);

  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 overflow-hidden rounded-md bg-card ${className}`}
    >
      {uri && (
        // eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URI, or a small picture already sized for this
        <img src={uri} alt="" className="h-full w-full object-cover" />
      )}
    </span>
  );
}
