import type { Metadata } from "next";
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
      className={`${antonio.variable} ${albertSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
