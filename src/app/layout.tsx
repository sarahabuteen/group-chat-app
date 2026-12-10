import type { Metadata } from "next";
import { InlineScript } from "@/components/inline-script";
import { Albert_Sans, Antonio } from "next/font/google";
import "./globals.css";

// starter/tokens.css points --font-display and --font-text at these variables.
const antonio = Antonio({
  variable: "--font-antonio",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const albertSans = Albert_Sans({
  variable: "--font-albert-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Light or dark, decided before the first paint so the page never
// flashes the wrong one: the choice remembered on this device, or else
// the system's, followed as it changes (src/components/chat/theme-mode.tsx
// is the control).
const THEME_SCRIPT = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function s(){var t;try{t=localStorage.getItem("theme")}catch(e){}d.dataset.theme=t==="light"||t==="dark"?t:m.matches?"dark":"light"}s();m.addEventListener("change",s);window.__setTheme=s})()`;

export const metadata: Metadata = {
  title: "Usuals",
  description: "Where your club talks between meet-ups.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-club="neutral" is the product's own brand, used outside a club.
    // A club's container sets its own data-club (see DESIGN.md, Colors).
    <html
      lang="en"
      data-club="neutral"
      // The script below sets data-theme before React is there.
      suppressHydrationWarning
      className={`${antonio.variable} ${albertSans.variable} h-full antialiased`}
    >
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
