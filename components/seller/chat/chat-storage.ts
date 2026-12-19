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
    if (key?.startsWith(LEGACY_STORAGE_KEY_PREFIX) || key?.startsWith(STORAGE_KEY_PREFIX)) localStorage.removeItem(key);
  }
  legacyCacheCleared = true;
}
export const BROADCAST_CHANNEL_NAME = 'ugc_custom_order_chat_channel';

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

export async function fetchMessagesAsync(conversationId: string): Promise<ChatMessage[]> {
  try { clearLegacyChatCache(); } catch { /* Storage may be unavailable. */ }
  const response = await getBackendChatMessages<ChatMessage>(conversationId);
  if (!Array.isArray(response?.data)) throw new Error('Histórico indisponível.');
  return response.data;
}

export function syncChatMessages(previous: ChatMessage[], remote: ChatMessage[], conversationId: string) {
  const remoteIds = new Set(remote.map(message => message.id));
  return mergeMessages(previous.filter(message =>
    message.conversationId === conversationId && (!message.proposal || remoteIds.has(message.id))
  ), remote);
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
  if (!res?.data?.id) throw new Error('O servidor não confirmou o envio.');
  const confirmed = { ...res.data, localId: message.id };
  broadcastMessage(confirmed);
  return confirmed;
}

export async function updateProposalStatus(
  conversationId: string,
  proposalId: string,
  status: NonNullable<ChatMessage['proposal']>['status'] | 'approved'
) {
  const response = await updateBackendChatProposal(conversationId, proposalId, status);
  const updatedStatus = response.data?.status;
  if (!response.data?.updated || !updatedStatus) throw new Error('Esta proposta não pode ser atualizada nesta etapa.');

  try {
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.postMessage({
        type: 'PROPOSAL_STATUS_UPDATED',
        conversationId,
        proposalId,
        status: updatedStatus,
      });
      channel.close();
    }
  } catch (err) {
    console.error('Erro ao atualizar proposta localmente:', err);
  }

  return updatedStatus;
}

export async function deleteConversation(conversationId: string): Promise<void> {
  if (typeof window === 'undefined') return;
  await deleteBackendChatConversation(conversationId);
  try {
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

export async function fetchConversationsListAsync(sellerId?: number): Promise<ChatConversationSummary[]> {
  try { clearLegacyChatCache(); } catch { /* Storage may be unavailable. */ }
  const response = await getBackendChatConversations<ChatConversationSummary>(sellerId);
  if (!Array.isArray(response?.data)) throw new Error('Lista de conversas indisponível.');
  return response.data;
}

export function subscribeToRealtimeChat(
  conversationId: string,
  onNewMessage: (message: ChatMessage, isNew: boolean) => void,
  onStatusUpdate: (proposalId: string, status: string) => void
): () => void {
  if (typeof window === 'undefined') return () => { };

  // 1. Escuta via BroadcastChannel (instantâneo entre abas)
  let channel: BroadcastChannel | null = null;
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.onmessage = (event) => {
      const data = event.data;
      if (!data) return;

      if (data.type === 'NEW_MESSAGE' && data.conversationId === conversationId && isServerMessage(data.message)) {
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

  const lastBackendStates = new Map<string, string | undefined>();
  return () => channel?.close();
}
