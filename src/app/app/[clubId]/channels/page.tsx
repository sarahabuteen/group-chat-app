import { ClubChannels } from "@/components/chat/club-channels";

// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function ClubChannelsPage({
  params,
}: PageProps<"/app/[clubId]/channels">) {
  return <ClubChannels params={params} />;
}
