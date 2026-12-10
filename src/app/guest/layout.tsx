import { Suspense } from "react";
import { preconnect, preload } from "react-dom";
import { GuestChat } from "@/components/chat/guest-chat";
import { arrivalPhoto } from "@/lib/guest/build";

// Everything under /guest is the chat with no sign-in, on the sample data.
// It loads in the browser, so there's nothing for Next.js to validate for
// instant navigation until that data is there.
export const instant = false;

export default function GuestLayout({ children }: LayoutProps<"/guest">) {
  // The club's data is asked for by the app's code, which has to arrive
  // first. Asking from the page itself starts it alongside the code, and
  // the photos' host is greeted early for the same reason.
  preload("/guest/data", { as: "fetch", crossOrigin: "anonymous" });
  preconnect("https://images.unsplash.com");
  const photo = arrivalPhoto();
  if (photo) preload(photo, { as: "image", fetchPriority: "high" });

  return (
    <Suspense>
      <GuestChat>{children}</GuestChat>
    </Suspense>
  );
}
