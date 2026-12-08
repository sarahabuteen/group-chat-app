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
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({
  createSource,
  basePath,
  children,
}: {
  createSource: () => DataSource;
  basePath: string;
  children: ReactNode;
}) {
  const [value] = useState(() => ({
    store: createChatStore(createSource()),
    basePath,
  }));

  useEffect(() => {
    void value.store.getState().load();
  }, [value]);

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
