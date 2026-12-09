import { ChannelDetails } from "@/components/chat/channel-details";

// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function ChannelDetailsPage({
  params,
}: PageProps<"/app/[clubId]/[channelId]/details">) {
  return <ChannelDetails params={params} />;
}
