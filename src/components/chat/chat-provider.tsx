"use client";

import {
  createContext,
  use,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useStore } from "zustand";
import {
  createChatStore,
  type ChatState,
  type ChatStore,
} from "@/lib/chat/store";
import type { DataSource } from "@/lib/chat/types";

type ChatContextValue = {
  store: ChatStore;
  // Where this chat lives: "/app" for members, "/guest" for guests.
  basePath: string;
  // A guest's chat lives in the tab: nothing is saved, and there's no
  // account to sign out of.
  guest: boolean;
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({
  createSource,
  basePath,
  guest = false,
  children,
}: {
  createSource: () => DataSource;
  basePath: string;
  guest?: boolean;
  children: ReactNode;
}) {
  const [value] = useState(() => ({
    store: createChatStore(createSource()),
    basePath,
    guest,
  }));

  useEffect(() => value.store.getState().start(), [value]);

  return <ChatContext value={value}>{children}</ChatContext>;
}

function useChatContext() {
  const value = use(ChatContext);
  if (!value) throw new Error("useChat needs a ChatProvider above it");
  return value;
}

export function useChat<T>(selector: (state: ChatState) => T) {
  return useStore(useChatContext().store, selector);
}

export function useBasePath() {
  return useChatContext().basePath;
}

export function useIsGuest() {
  return useChatContext().guest;
}
