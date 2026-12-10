import { ClubShell } from "@/components/chat/club-shell";

// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function ClubLayout({
  children,
}: LayoutProps<"/guest/[clubId]">) {
  return <ClubShell>{children}</ClubShell>;
}
