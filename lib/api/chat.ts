/** Chat em tempo real e propostas. */
import { request } from './client';

/**
 * MÓDULO DE CHAT EM TEMPO REAL ESTILO WHATSAPP (Sincronizado via Servidor Fastify)
 */
export interface SendChatMessagePayload {
  conversation_id: string;
  sender_id: number;
  sender_name: string;
  sender_role: 'buyer' | 'seller';
  receiver_id?: number;
  receiver_name?: string;
  text?: string;
  attachments?: Array<{
    id: string;
    type: 'image' | 'file';
    url: string;
    name: string;
    format?: string;
    size?: number;
  }>;
  proposal?: unknown;
}

export async function getBackendChatMessages<T = unknown>(
  conversationId: string
): Promise<{ success: boolean; data: T[] }> {
  return request<{ success: boolean; data: T[] }>(
    `/api/chat/messages/${conversationId}`,
    { method: 'GET' }
  );
}

export async function sendBackendChatMessage<T = unknown>(
  payload: SendChatMessagePayload
): Promise<{ success: boolean; data: T; message: string }> {
  return request<{ success: boolean; data: T; message: string }>(
    '/api/chat/messages',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function getBackendChatConversations<T = unknown>(
  userId?: number
): Promise<{ success: boolean; data: T[] }> {
  const query = userId ? `?user_id=${userId}` : '';
  return request<{ success: boolean; data: T[] }>(
    `/api/chat/conversations${query}`,
    { method: 'GET' }
  );
}

export async function updateBackendChatProposal(
  conversationId: string,
  proposalId: string,
  status: string
): Promise<{ success: boolean; data: { updated: boolean; status?: import('@/components/seller/chat/types').CustomOrderProposal['status'] }; message: string }> {
  return request(
    `/api/chat/proposals/${conversationId}/${proposalId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function deleteBackendChatConversation(
  conversationId: string
): Promise<{ success: boolean; data: { deleted: boolean }; message: string }> {
  return request<{ success: boolean; data: { deleted: boolean }; message: string }>(
    `/api/chat/conversations/${conversationId}`,
    { method: 'DELETE' }
  );
}

export async function changeBackendChatProposal(
  conversationId: string,
  proposalId: string,
  details?: import('@/components/seller/chat/types').CustomOrderProposal,
): Promise<{ success: boolean }> {
  return request(`/api/chat/proposals/${encodeURIComponent(conversationId)}/${encodeURIComponent(proposalId)}/details`, details
    ? { method: 'PATCH', body: JSON.stringify(details) }
    : { method: 'DELETE' });
}

export async function startProposalCheckout(proposalId: string, stage: 'deposit' | 'balance'): Promise<void> {
  const response = await request<{ data: { url: string } }>(
    `/api/chat/proposals/${encodeURIComponent(proposalId)}/checkout/${stage}`,
    { method: 'POST' }
  );
  window.location.assign(response.data.url);
}

export async function verifyAsaasProposalPayment(proposalId: string, stage: 'deposit' | 'balance'): Promise<void> {
  await request(`/api/chat/proposals/${encodeURIComponent(proposalId)}/verify-asaas/${stage}`, { method: 'POST' });
}

export async function verifyProposalCheckout(sessionId: string): Promise<void> {
  await request('/api/chat/proposals/verify-payment', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}
