'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/context/auth-context';
import { BROADCAST_CHANNEL_NAME, fetchConversationsListAsync } from './chat-storage';
import { connectChatEvents, requestChatSync, startChatSync } from './chat-sync';
import type { ChatConversationSummary, ChatMessage } from './types';

const ChatInbox = createContext({ conversations: [] as ChatConversationSummary[], unread: new Set<string>(), failed: false });

export function useChatInbox() {
  return useContext(ChatInbox);
}

const readEvent = 'ugc-chat-read';

export function markChatRead(userId: number, conversationId: string, messages: ChatMessage[]) {
  if (document.visibilityState !== 'visible') return;
  const key = `ugc-chat-read:${userId}:${conversationId}`;
  const previous = Number(localStorage.getItem(key)) || 0;
  const latest = messages.reduce((id, message) =>
    message.conversationId === conversationId && message.senderId !== userId && /^msg_\d+$/.test(message.id)
      ? Math.max(id, Number(message.id.slice(4)))
      : id, previous);
  if (latest > previous) {
    localStorage.setItem(key, String(latest));
    window.dispatchEvent(new Event(readEvent));
  }
}

export function ChatInboxProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const userId = isAuthenticated ? user?.user_id : undefined;
  return <InboxSession key={userId} userId={userId}>{children}</InboxSession>;
}

function InboxSession({ userId, children }: { userId?: number; children: ReactNode }) {
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [failed, setFailed] = useState(false);
  const [, refreshRead] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const controller = new AbortController();
    const refresh = () => refreshRead(value => value + 1);

    async function loadConversations() {
      try {
        const result = await fetchConversationsListAsync();
        if (active) {
          setConversations(result);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }

    const stopSync = startChatSync(loadConversations, 8000);
    connectChatEvents(controller.signal);
    const channel = typeof BroadcastChannel === 'undefined'
      ? null
      : new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel?.addEventListener('message', requestRefresh);
    window.addEventListener(readEvent, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      active = false;
      controller.abort();
      stopSync();
      channel?.close();
      window.removeEventListener(readEvent, refresh);
      window.removeEventListener('storage', refresh);
    };
    function requestRefresh(event: MessageEvent<{ conversationId?: string }>) {
      if (event.data?.conversationId) requestChatSync(event.data.conversationId);
    }
  }, [userId]);

  const unread = new Set(conversations.filter(conversation =>
    (conversation.lastIncomingMessageId ?? 0) >
    (Number(localStorage.getItem(`ugc-chat-read:${userId}:${conversation.conversationId}`)) || 0)
  ).map(conversation => conversation.conversationId));

  return <ChatInbox.Provider value={{ conversations, unread, failed }}>{children}</ChatInbox.Provider>;
}
