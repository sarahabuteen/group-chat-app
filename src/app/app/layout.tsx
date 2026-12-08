import { Suspense } from "react";
import { MemberChat } from "@/components/chat/member-chat";

// Everything under /app is the signed-in chat. It runs in the browser; the
// proxy has already turned away anyone without a session.
// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <Suspense>
      <MemberChat>{children}</MemberChat>
    </Suspense>
  );
}
