"use client";

import { useRouter } from "next/navigation";
import { use } from "react";
import { ChannelForm } from "./channel-form";
import { useBasePath, useChat } from "./chat-provider";
import { SubpageHeader } from "./subpage-header";

export function NewChannel({
  params,
}: {
  params: Promise<{ clubId: string }>;
}) {
  const { clubId } = use(params);
  const router = useRouter();
  const basePath = useBasePath();
  const createChannel = useChat((state) => state.createChannel);

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <SubpageHeader
        title="New channel"
        backHref={`${basePath}/${clubId}/channels`}
        backLabel="Back to Browse channels"
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 tablet:px-6 desktop:px-8">
        <div className="max-w-lg">
          <ChannelForm
            initial={{ name: "", topic: "", isPrivate: false }}
            choosePrivacy
            submitLabel="Create channel"
            pendingLabel="Creating…"
            onSubmit={async (draft) => {
              const id = await createChannel(clubId, draft);
              router.replace(`${basePath}/${clubId}/${id}`);
            }}
          />
        </div>
      </div>
    </main>
  );
}
