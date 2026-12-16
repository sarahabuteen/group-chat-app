"use client";

// A script that runs as the page is parsed, before the first paint. React
// warns when it renders a script on the client, where it wouldn't run
// anyway, so there it's plain text (Next.js docs, Preventing flash before
// hydration).
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
