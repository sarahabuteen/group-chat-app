// Decorative: the person's name is always beside it. Shows the picture
// they uploaded, or else the one generated from their seed, which the
// server draws (src/app/avatars/[seed]/route.ts).
export function Avatar({
  seed,
  url,
  className = "",
}: {
  seed: string;
  url?: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 overflow-hidden rounded-md bg-card ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG, or a small picture already sized for this */}
      <img
        src={url ?? `/avatars/${encodeURIComponent(seed)}`}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </span>
  );
}
