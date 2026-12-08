import { Suspense } from "react";
import { GuestChat } from "@/components/chat/guest-chat";

// Everything under /guest is the chat with no sign-in, on the sample data.
// It loads in the browser, so there's nothing for Next.js to validate for
// instant navigation until that data is there.
export const instant = false;

export default function GuestLayout({ children }: LayoutProps<"/guest">) {
  return (
    <Suspense>
      <GuestChat>{children}</GuestChat>
    </Suspense>
  );
}
