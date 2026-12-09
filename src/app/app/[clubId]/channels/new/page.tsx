import { NewChannel } from "@/components/chat/new-channel";

// The chat loads its data in the browser, so there's nothing for Next.js to
// validate for instant navigation until that data is there.
export const instant = false;

export default function NewChannelPage({
  params,
}: PageProps<"/app/[clubId]/channels/new">) {
  return <NewChannel params={params} />;
}
