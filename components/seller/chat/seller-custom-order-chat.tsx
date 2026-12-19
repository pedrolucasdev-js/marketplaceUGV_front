'use client';

import { ChatAvatar } from './chat-avatar';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { markChatRead, useChatInbox } from '@/components/seller/chat/chat-inbox';
import { startChatSync } from './chat-sync';
import { TbMessage, TbX, TbShieldCheck, TbExternalLink } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { verifyAsaasProposalPayment, verifyProposalCheckout } from '@/lib/api';
import {
  ChatMessage,
  ChatAttachment,
  CustomOrderProposal,
} from './types';
import {
  getConversationKey,
  fetchMessagesAsync,
  saveMessage,
  updateProposalStatus,
  subscribeToRealtimeChat,
  mergeMessages,
  syncChatMessages,
} from './chat-storage';
import { ChatMessageList } from './chat-message-list';
import { ChatInputBar } from './chat-input-bar';
import { FollowGatePanel, useFollowState, type FollowHook } from '../follow/follow-seller';

interface SellerCustomOrderChatProps {
  sellerId: number;
  sellerName: string;
  sellerAvatar?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  embedded?: boolean;
  /** Estado "seguir" já carregado pela página (opcional). */
  follow?: FollowHook;
}

export function SellerCustomOrderChat({
  sellerId,
  sellerName,
  sellerAvatar,
  isOpen,
  onClose,
  onOpen,
  embedded = false,
  follow: followFromParent,
}: SellerCustomOrderChatProps) {
  const { user } = useAuth();
  const ownFollow = useFollowState(sellerId, !followFromParent);
  const follow = followFromParent ?? ownFollow;
  // Só conversa quem foi aprovado pelo vendedor (o servidor também confere).
  const canMessage = follow.isSelf || follow.state?.can_message === true;
  const followStatus = follow.state?.status;
  const refreshFollow = follow.refresh;

  // Enquanto o pedido estiver pendente, confere de tempos em tempos se foi aprovado.
  useEffect(() => {
    if (!isOpen || followStatus !== 'pending') return;
    const timer = setInterval(() => void refreshFollow(), 30_000);
    return () => clearInterval(timer);
  }, [isOpen, followStatus, refreshFollow]);

  // Verifica se o usuário logado é o próprio dono da loja
  const isUserTheSeller = Boolean(user && user.user_id === sellerId);


  const currentBuyerId = useMemo(() => {
    if (user && user.user_id !== sellerId) {
      return user.user_id;
    }
    return 0;
  }, [user, sellerId]);

  const currentBuyerName = useMemo(() => {
    if (user && user.user_id !== sellerId) {
      return user.username;
    }
    return 'Visitante';
  }, [user, sellerId]);

  const currentBuyerAvatar = user && user.user_id !== sellerId ? user.avatar_url ?? undefined : undefined;

  const conversationId = useMemo(() => {
    return currentBuyerId ? getConversationKey(currentBuyerId, sellerId) : '';
  }, [currentBuyerId, sellerId]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { unread } = useChatInbox();
  const unreadBadge = Math.max(unreadCount, unread.has(conversationId) ? 1 : 0);

  useEffect(() => {
    if (!isOpen || !currentBuyerId || !conversationId) return;
    const mark = () => markChatRead(currentBuyerId, conversationId, messages);
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  }, [currentBuyerId, conversationId, messages, isOpen]);

  useEffect(() => {
    if (!conversationId) return;
    let isCancelled = false;

    const refreshMessages = () => fetchMessagesAsync(conversationId)
      .then((remote) => {
        if (!isCancelled && remote) {
          setMessages((previous) => syncChatMessages(previous, remote, conversationId));
        }
      })
      .catch(() => {
        // Falha tratada silenciosamente sem logs indevidos no console
      });
    const stopSync = isOpen ? startChatSync(refreshMessages, 5000, conversationId) : undefined;

    // Inscreve no canal em tempo real (BroadcastChannel)
    const unsubscribe = subscribeToRealtimeChat(
      conversationId,
      (newMsg, isNew) => {
        if (isCancelled) return;
        setMessages((prev) => mergeMessages(prev, [newMsg]));
        if (!isOpen && isNew && newMsg.senderId !== currentBuyerId) {
          setUnreadCount((count) => count + 1);
        }
      },
      (propId, status) => {
        if (isCancelled) return;
        setMessages((prev) =>
          prev.map((m) => {
            if (m.proposal && m.proposal.id === propId) {
              return {
                ...m,
                proposal: {
                  ...m.proposal,
                  status: status as CustomOrderProposal['status'],
                },
              };
            }
            return m;
          })
        );
      }
    );

    return () => {
      isCancelled = true;
      stopSync?.();
      unsubscribe();
    };
  }, [conversationId, currentBuyerId, isOpen]);

  useEffect(() => {
    if (!conversationId) return;
    const url = new URL(window.location.href);
    const sessionId = url.searchParams.get('proposal_session');
    const proposalId = url.searchParams.get('asaas_proposal');
    const stage = url.searchParams.get('asaas_stage');
    if (!sessionId && (!proposalId || (stage !== 'deposit' && stage !== 'balance'))) return;
    let active = true;
    const verification = proposalId && (stage === 'deposit' || stage === 'balance')
      ? verifyAsaasProposalPayment(proposalId, stage)
      : verifyProposalCheckout(sessionId!);
    verification.then(async () => {
      if (!active) return;
      url.searchParams.delete('proposal_session');
      url.searchParams.delete('asaas_proposal');
      url.searchParams.delete('asaas_stage');
      window.history.replaceState(window.history.state, '', url);
      const remote = await fetchMessagesAsync(conversationId);
      if (active && remote) setMessages(previous => syncChatMessages(previous, remote, conversationId));
    }).catch(() => {
      // O cliente pode tentar novamente pelo botão de pagamento no chat.
    });
    return () => { active = false; };
  }, [conversationId]);

  const handleOpenChat = () => {
    setUnreadCount(0);
    onOpen();
  };

  // Cliente envia mensagem de texto e/ou anexos para o vendedor
  const handleSendMessage = async (text: string, attachments: ChatAttachment[]) => {
    if (!conversationId) return;
    const newMessage: ChatMessage = {
      id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      conversationId,
      senderId: currentBuyerId,
      senderName: currentBuyerName,
      senderRole: 'buyer',
      text: text || undefined,
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      const saved = await saveMessage(newMessage, {
        receiverId: sellerId,
        receiverName: sellerName,
      });
      if (saved) setMessages((prev) => mergeMessages(prev, [saved]));
    } catch (error) {
      // Se o envio foi recusado (ex.: o vendedor removeu a aprovação), atualiza o estado.
      void refreshFollow();
      throw error;
    }
  };

  // Atualiza status do pedido personalizado
  const handleUpdateProposalStatus = async (
    proposalId: string,
    status: CustomOrderProposal['status'] | 'approved'
  ) => {
    const updatedStatus = await updateProposalStatus(conversationId, proposalId, status);
    setMessages((prev) =>
      prev.map((m) => {
        if (m.proposal && m.proposal.id === proposalId) {
          return {
            ...m,
            proposal: {
              ...m.proposal,
              status: updatedStatus,
            },
          };
        }
        return m;
      })
    );
  };

  return (
    <>
      {/* Botão Flutuante (Light Modern Style) */}
      {!embedded && !isOpen && (
        <button
          type="button"
          onClick={handleOpenChat}
          className="fixed bottom-6 right-6 z-40 px-4 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-xl flex items-center gap-2.5 transition-all hover:scale-105 active:scale-95 cursor-pointer border border-slate-700/50"
        >
          <div className="relative">
            <TbMessage className="w-4 h-4 fill-white text-white" />
            {unreadBadge > 0 && (
              <span className="absolute -top-2.5 -right-2.5 w-4.5 h-4.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center animate-bounce">
                {unreadBadge}
              </span>
            )}
          </div>
          <span className="tracking-wide">Conversar com {sellerName}</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      )}

      {/* Caixa de Chat do Cliente com o Vendedor (Light Discord Style) */}
      {isOpen && (
        <div className={`flex h-[620px] max-h-[88vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white ${embedded ? "w-full" : "fixed right-4 bottom-4 z-50 w-[95vw] shadow-2xl sm:w-[460px]"}`}>
          {/* Header Estilo Discord Claro */}
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2 select-none shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-9 h-9 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 ring-1 ring-slate-300">
                <ChatAvatar url={sellerAvatar} name={sellerName} />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-slate-900 truncate">
                    {sellerName}
                  </h4>
                  <TbShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  Criador UGC • Encomendas abertas
                </p>
              </div>
            </div>

            {/* Botão Fechar */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-slate-200/80 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                title="Fechar Chat"
              >
                <TbX className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Aviso se o próprio criador estiver visualizando sua página pública */}
          {isUserTheSeller && (
            <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] text-amber-800 flex items-center justify-between gap-2 shrink-0">
              <span>Você está no chat como cliente. Responda no painel:</span>
              <Link
                href="/admin/conversas"
                className="font-bold underline text-indigo-700 flex items-center gap-0.5 shrink-0"
              >
                <span>Abrir Painel</span>
                <TbExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}

          {/* Lista de Mensagens */}
          <div className="flex-1 overflow-hidden flex flex-col bg-white">
            <ChatMessageList
              messages={messages}
              currentUserId={currentBuyerId}
              currentUserRole="buyer"
              sellerName={sellerName}
              sellerAvatar={sellerAvatar ?? undefined}
              buyerName={currentBuyerName}
              buyerAvatar={currentBuyerAvatar}
              onUpdateProposalStatus={handleUpdateProposalStatus}
            />
          </div>

          {/* Barra de Entrada (só para clientes aprovados pelo vendedor) */}
          {canMessage ? (
            <ChatInputBar
              onSendMessage={handleSendMessage}
              isCurrentUserSeller={false}
              placeholder={`Conversar com @${sellerName}`}
            />
          ) : (
            <FollowGatePanel follow={follow} sellerName={sellerName} />
          )}
        </div>
      )}

    </>
  );
}
