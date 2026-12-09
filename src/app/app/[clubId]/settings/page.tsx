import { ClubSettings } from "@/components/chat/club-settings";

// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function ClubSettingsPage({
  params,
}: PageProps<"/app/[clubId]/settings">) {
  return <ClubSettings params={params} />;
}
