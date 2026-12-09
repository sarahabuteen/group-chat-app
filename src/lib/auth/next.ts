// Where to send someone after signing in or opening an emailed link: only
// ever a page of this app. Anything else (another site, a tricky path)
// falls back to the app's front door.
const APP_PATH = /^\/app(\/[A-Za-z0-9/_-]*)?$/;

export function safeNext(
  next: string | null | undefined,
  allow: string[] = [],
) {
  if (!next) return "/app";
  if (allow.includes(next)) return next;
  return APP_PATH.test(next) && !next.includes("//") ? next : "/app";
}
