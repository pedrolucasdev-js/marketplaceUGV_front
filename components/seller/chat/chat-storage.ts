import { ChatMessage, ChatConversationSummary } from './types';
import {
  getBackendChatMessages,
  sendBackendChatMessage,
  getBackendChatConversations,
  updateBackendChatProposal,
  deleteBackendChatConversation,
} from '@/lib/api';

const LEGACY_STORAGE_KEY_PREFIX = 'ugc_chat_messages_';
const STORAGE_KEY_PREFIX = 'ugc_chat_v2_messages_';
let legacyCacheCleared = false;

function clearLegacyChatCache(): void {
  if (legacyCacheCleared) return;
  for (let index = localStorage.length - 1; index >= 0; index--) {
    const key = localStorage.key(index);
    if (key?.startsWith(LEGACY_STORAGE_KEY_PREFIX)) localStorage.removeItem(key);
  }
  legacyCacheCleared = true;
}
const BROADCAST_CHANNEL_NAME = 'ugc_custom_order_chat_channel';

export function getConversationKey(user1Id: number, user2Id: number): string {
  const [min, max] = [user1Id, user2Id].sort((a, b) => a - b);
  return `${min}_${max}`;
}

function isServerMessage(message: ChatMessage): boolean {
  return /^msg_\d+$/.test(message.id);
}

function matchesLegacyMessage(a: ChatMessage, b: ChatMessage): boolean {
  if (isServerMessage(a) === isServerMessage(b) || a.localId || b.localId) return false;

  const local = isServerMessage(a) ? b : a;
  const server = isServerMessage(a) ? a : b;
  const escapedText = (local.text || '').trim().replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return /^msg_\d+_[a-z0-9]+$/.test(local.id) &&
    local.conversationId === server.conversationId &&
    local.senderId === server.senderId &&
    local.senderRole === server.senderRole &&
    escapedText === (server.text || '').trim() &&
    local.proposal?.title === server.proposal?.title &&
    (local.attachments || []).map((item) => item.id).join(',') ===
      (server.attachments || []).map((item) => item.id).join(',') &&
    Math.abs(Date.parse(local.createdAt) - Date.parse(server.createdAt)) <= 10000;
}

export function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const result = [...existing];

  for (const message of incoming) {
    const exact = result.find((current) => current.id === message.id);
    const linked = result.find((current) =>
      current.id === message.localId || current.localId === message.id
    );
    const match = exact || linked || result.find((current) => matchesLegacyMessage(current, message));

    if (!match) {
      result.push(message);
      continue;
    }

    const confirmed = isServerMessage(message) ? message : match;
    const merged = {
      ...match,
      ...message,
      ...confirmed,
      localId: message.localId || match.localId,
    };

    // A atualização periódica pode ter inserido o ID oficial antes da confirmação.
    for (let index = result.length - 1; index >= 0; index--) {
      if (result[index] === match || result[index] === linked) {
        result.splice(index, 1);
      }
    }
    result.push(merged);
  }

  return result.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function loadMessages(conversationId: string): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    clearLegacyChatCache();
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${conversationId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Deduplica na leitura para limpar qualquer sujeira anterior
    return mergeMessages([], parsed);
  } catch {
    return [];
  }
}

export async function fetchMessagesAsync(conversationId: string): Promise<ChatMessage[]> {
  try {
    const res = await getBackendChatMessages<ChatMessage>(conversationId);
    if (res && res.data && Array.isArray(res.data)) {
      const merged = mergeMessages(loadMessages(conversationId), res.data);
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          `${STORAGE_KEY_PREFIX}${conversationId}`,
          JSON.stringify(merged)
        );
      }
      return merged;
    }
  } catch { }
  return loadMessages(conversationId);
}

function broadcastMessage(message: ChatMessage): void {
  if (!('BroadcastChannel' in window)) return;

  const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  channel.postMessage({
    type: 'NEW_MESSAGE',
    conversationId: message.conversationId,
    message,
  });
  channel.close();
}

export async function saveMessage(
  message: ChatMessage,
  receiverInfo?: { receiverId?: number; receiverName?: string }
): Promise<ChatMessage | undefined> {
  if (typeof window === 'undefined') return;

  // Propostas só aparecem após a confirmação do servidor.
  if (!message.proposal) {
    // 1. Atualização Otimista Local
    try {
      const current = loadMessages(message.conversationId);
      const updated = mergeMessages(current, [message]);
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${message.conversationId}`,
        JSON.stringify(updated)
      );

      // 2. Transmissão imediata via BroadcastChannel (mesmo navegador)
      broadcastMessage(message);
    } catch (err) {
      console.error('Erro ao salvar localmente:', err);
    }
  }

  // 3. Persistência no Backend (Servidor Fastify)
  try {
    const res = await sendBackendChatMessage<ChatMessage>({
      conversation_id: message.conversationId,
      sender_id: message.senderId,
      sender_name: message.senderName,
      sender_role: message.senderRole,
      receiver_id: receiverInfo?.receiverId,
      receiver_name: receiverInfo?.receiverName,
      text: message.text,
      attachments: message.attachments,
      proposal: message.proposal,
    });
    // Se o backend retornou a mensagem criada com ID real, reconcilia no localStorage
    if (res?.data?.id) {
      const serverMsg = { ...res.data, localId: message.id };
      try {
        const current = loadMessages(message.conversationId);
        const reconciled = mergeMessages(current, [serverMsg]);
        localStorage.setItem(
          `${STORAGE_KEY_PREFIX}${message.conversationId}`,
          JSON.stringify(reconciled)
        );
      } catch {
        // A mensagem já foi gravada no servidor.
      }
      broadcastMessage(serverMsg);
      return serverMsg;
    }
    throw new Error('O servidor não confirmou o envio.');
  } catch (err) {
    if (message.proposal) throw err;
    console.warn('[Chat] Servidor offline ou pendente de sincronização:', err);
  }
}

export async function updateProposalStatus(
  conversationId: string,
  proposalId: string,
  status: NonNullable<ChatMessage['proposal']>['status']
): Promise<void> {
  if (typeof window === 'undefined') return;

  const response = await updateBackendChatProposal(conversationId, proposalId, status);
  if (!response.data?.updated) throw new Error('Esta proposta não pode ser atualizada nesta etapa.');

  // Local
  try {
    const current = loadMessages(conversationId);
    const updated = current.map((msg) => {
      if (msg.proposal && msg.proposal.id === proposalId) {
        return {
          ...msg,
          proposal: {
            ...msg.proposal,
            status,
          },
        };
      }
      return msg;
    });

    localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${conversationId}`,
      JSON.stringify(updated)
    );

    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage({
        type: 'PROPOSAL_STATUS_UPDATED',
        conversationId,
        proposalId,
        status,
      });
      channel.close();
    }
  } catch (err) {
    console.error('Erro ao atualizar proposta localmente:', err);
  }

}

export async function deleteConversation(conversationId: string): Promise<void> {
  if (typeof window === 'undefined') return;
  await deleteBackendChatConversation(conversationId);
  try {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${conversationId}`);
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage({
        type: 'CONVERSATION_DELETED',
        conversationId,
      });
      channel.close();
    }
  } catch { }

}

export function getConversationsList(sellerId?: number): ChatConversationSummary[] {
  if (typeof window === 'undefined') return [];

  const conversations: ChatConversationSummary[] = [];

  try {
    clearLegacyChatCache();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(STORAGE_KEY_PREFIX)) continue;

      const conversationId = key.slice(STORAGE_KEY_PREFIX.length);
      if (sellerId !== undefined && !conversationId.split('_').includes(String(sellerId))) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;


      const messages: ChatMessage[] = JSON.parse(raw);
      if (!Array.isArray(messages) || messages.length === 0) continue;

      const buyerMsg = messages.find((m) => m.senderRole === 'buyer') || messages[0];
      const sellerMsg = messages.find((m) => m.senderRole === 'seller');
      const lastMsg = messages[messages.length - 1];
      if (!lastMsg) continue;

      const proposalMsg = [...messages].reverse().find((m) => Boolean(m.proposal));
      const clientId = buyerMsg ? buyerMsg.senderId : 9999;
      const clientName = buyerMsg ? buyerMsg.senderName : 'Cliente Comprador';
      const sId = sellerMsg ? sellerMsg.senderId : sellerId || 1;
      const sName = sellerMsg ? sellerMsg.senderName : 'Criador Oficial';

      let lastMessagePreview = lastMsg.text || '';
      if (!lastMessagePreview && lastMsg.attachments && lastMsg.attachments.length > 0 && lastMsg.attachments[0]) {
        lastMessagePreview = `📎 ${lastMsg.attachments[0].name}`;
      } else if (lastMsg.proposal) {
        lastMessagePreview = `✨ Pedido: ${lastMsg.proposal.title}`;
      }

      conversations.push({
        conversationId,
        clientId,
        clientName,
        clientAvatar: undefined,
        sellerId: sId,
        sellerName: sName,
        sellerAvatar: undefined,
        lastMessage: lastMessagePreview || 'Conversa iniciada',
        lastMessageAt: lastMsg.createdAt,
        proposal: proposalMsg?.proposal,
        unreadCount: 0,
      });
    }

    return conversations.sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );
  } catch (err) {
    console.error('Erro ao listar conversas:', err);
    return conversations;
  }
}

export async function fetchConversationsListAsync(
  sellerId?: number
): Promise<ChatConversationSummary[]> {
  try {
    const res = await getBackendChatConversations<ChatConversationSummary>(sellerId);
    if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
      return res.data;
    }
  } catch { }

  return getConversationsList(sellerId);
}

export function subscribeToRealtimeChat(
  conversationId: string,
  onNewMessage: (message: ChatMessage, isNew: boolean) => void,
  onStatusUpdate?: (proposalId: string, status: string) => void
): () => void {
  if (typeof window === 'undefined') return () => { };

  // 1. Escuta via BroadcastChannel (instantâneo entre abas)
  let channel: BroadcastChannel | null = null;
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.onmessage = (event) => {
      const data = event.data;
      if (!data) return;

      if (data.type === 'NEW_MESSAGE' && data.conversationId === conversationId) {
        const message = data.message as ChatMessage;
        const isNew = !lastBackendStates.has(message.id) &&
          !(message.localId && lastBackendStates.has(message.localId));
        lastBackendStates.set(message.id, message.proposal?.status);
        if (message.localId) lastBackendStates.delete(message.localId);
        onNewMessage(message, isNew);
      } else if (
        data.type === 'PROPOSAL_STATUS_UPDATED' &&
        data.conversationId === conversationId &&
        onStatusUpdate
      ) {
        onStatusUpdate(data.proposalId, data.status);
      }
    };
  }

  const initialMessages = loadMessages(conversationId);

  const lastBackendStates = new Map(
    initialMessages
      .map((msg) => [msg.id, msg.proposal?.status] as const)
  );

  let polling = false;
  let active = true;
  const pollInterval = setInterval(async () => {
    if (polling) return;
    polling = true;
    try {
      const res = await getBackendChatMessages<ChatMessage>(conversationId);
      if (active && res && res.data && Array.isArray(res.data)) {
        const current = loadMessages(conversationId);
        const merged = mergeMessages(current, res.data);

        const updates = res.data.filter((msg) =>
          !lastBackendStates.has(msg.id) || lastBackendStates.get(msg.id) !== msg.proposal?.status
        );
        if (updates.length > 0) {
          try {
            localStorage.setItem(
              `${STORAGE_KEY_PREFIX}${conversationId}`,
              JSON.stringify(merged)
            );
          } catch {
            // O cache local é opcional para sincronizar o chat.
          }

          // Notifica as novas mensagens para o ouvinte de estado
          for (const msg of updates) {
            const isNew = !lastBackendStates.has(msg.id);
            lastBackendStates.set(msg.id, msg.proposal?.status);
            onNewMessage(msg, isNew);
          }
        }
      }
    } catch { } finally {
      polling = false;
    }
  }, 2500);

  return () => {
    active = false;
    if (channel) {
      channel.close();
    }
    clearInterval(pollInterval);
  };
}

export function subscribeToAllConversations(
  sellerId: number | undefined,
  onChange: (conversations?: ChatConversationSummary[]) => void
): () => void {
  if (typeof window === 'undefined') return () => { };

  let channel: BroadcastChannel | null = null;
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.onmessage = async () => {
      const updated = await fetchConversationsListAsync(sellerId);
      onChange(updated);
    };
  }

  const handleStorageEvent = async (e: StorageEvent) => {
    if (e.key && e.key.startsWith(STORAGE_KEY_PREFIX)) {
      const updated = await fetchConversationsListAsync(sellerId);
      onChange(updated);
    }
  };
  window.addEventListener('storage', handleStorageEvent);

  // Polling de sincronização da lista a cada 2.5s
  const pollInterval = setInterval(async () => {
    try {
      const updated = await fetchConversationsListAsync(sellerId);
      onChange(updated);
    } catch { }
  }, 2500);

  return () => {
    if (channel) {
      channel.close();
    }
    window.removeEventListener('storage', handleStorageEvent);
    clearInterval(pollInterval);
  };
}
