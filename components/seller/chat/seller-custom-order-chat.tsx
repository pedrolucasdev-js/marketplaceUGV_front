'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  X,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { resolveFileUrl, startProposalCheckout, verifyProposalCheckout } from '@/lib/api';
import {
  ChatMessage,
  ChatAttachment,
  CustomOrderProposal,
} from './types';
import {
  getConversationKey,
  loadMessages,
  fetchMessagesAsync,
  saveMessage,
  updateProposalStatus,
  subscribeToRealtimeChat,
  mergeMessages,
} from './chat-storage';
import { ChatMessageList } from './chat-message-list';
import { ChatInputBar } from './chat-input-bar';
import { CustomOrderModal } from './custom-order-modal';

interface SellerCustomOrderChatProps {
  sellerId: number;
  sellerName: string;
  sellerAvatar?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
}

export function SellerCustomOrderChat({
  sellerId,
  sellerName,
  sellerAvatar,
  isOpen,
  onClose,
  onOpen,
}: SellerCustomOrderChatProps) {
  const { user } = useAuth();

  // Verifica se o usuário logado é o próprio dono da loja
  const isUserTheSeller = Boolean(user && user.user_id === sellerId);

  const [isModalOrderOpen, setIsModalOrderOpen] = useState(false);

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

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === 'undefined') return [];
    return loadMessages(conversationId);
  });
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!conversationId) return;
    let isCancelled = false;

    // Busca assíncrona das mensagens
    fetchMessagesAsync(conversationId)
      .then((remote) => {
        if (!isCancelled && remote && remote.length > 0) {
          setMessages((prev) => mergeMessages(prev, remote));
        }
      })
      .catch(() => {
        // Falha tratada silenciosamente sem logs indevidos no console
      });

    // Inscreve no canal em tempo real (BroadcastChannel + polling backend)
    const unsubscribe = subscribeToRealtimeChat(
      conversationId,
      (newMsg, isNew) => {
        if (isCancelled) return;
        setMessages((prev) => mergeMessages(prev, [newMsg]));
        if (!isOpen && isNew && newMsg.senderId !== currentBuyerId) {
          setUnreadCount((c) => c + 1);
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
      unsubscribe();
    };
  }, [conversationId, currentBuyerId, isOpen]);

  useEffect(() => {
    if (!conversationId) return;
    const url = new URL(window.location.href);
    const sessionId = url.searchParams.get('proposal_session');
    if (!sessionId) return;
    let active = true;
    verifyProposalCheckout(sessionId).then(() => {
      if (!active) return;
      url.searchParams.delete('proposal_session');
      window.history.replaceState(window.history.state, '', url);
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
  const handleSendMessage = (text: string, attachments: ChatAttachment[]) => {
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

    saveMessage(newMessage, {
      receiverId: sellerId,
      receiverName: sellerName,
    });
    setMessages((prev) => mergeMessages(prev, [newMessage]));
  };

  // Cliente envia proposta de pedido personalizado para o vendedor
  const handleSendCustomOrderProposal = async (proposal: CustomOrderProposal) => {
    if (!conversationId) throw new Error('Entre na sua conta para enviar uma proposta.');
    const newMessage: ChatMessage = {
      id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      conversationId,
      senderId: currentBuyerId,
      senderName: currentBuyerName,
      senderRole: 'buyer',
      text: `✨ Proposta de pedido: "${proposal.title}"`,
      proposal,
      createdAt: new Date().toISOString(),
    };

    const saved = await saveMessage(newMessage, {
      receiverId: sellerId,
      receiverName: sellerName,
    });
    if (!saved?.proposal) throw new Error('A proposta não foi confirmada.');
    setMessages((prev) => mergeMessages(prev, [saved]));
    try {
      if (saved.proposal.status === 'pending') await startProposalCheckout(saved.proposal.id, 'deposit');
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Não foi possível abrir o pagamento. Tente pelo chat.');
    }
  };

  // Atualiza status do pedido personalizado
  const handleUpdateProposalStatus = async (
    proposalId: string,
    status: CustomOrderProposal['status']
  ) => {
    await updateProposalStatus(conversationId, proposalId, status);
    setMessages((prev) =>
      prev.map((m) => {
        if (m.proposal && m.proposal.id === proposalId) {
          return {
            ...m,
            proposal: {
              ...m.proposal,
              status,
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
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpenChat}
          className="fixed bottom-6 right-6 z-40 px-4 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-xl flex items-center gap-2.5 transition-all hover:scale-105 active:scale-95 cursor-pointer border border-slate-700/50"
        >
          <div className="relative">
            <MessageSquare className="w-4 h-4 fill-white text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-2.5 -right-2.5 w-4.5 h-4.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </div>
          <span className="tracking-wide">Conversar com {sellerName}</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      )}

      {/* Caixa de Chat do Cliente com o Vendedor (Light Discord Style) */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[95vw] sm:w-[460px] h-[620px] max-h-[88vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-150">
          {/* Header Estilo Discord Claro */}
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2 select-none shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-9 h-9 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 ring-1 ring-slate-300">
                {sellerAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveFileUrl(sellerAvatar)}
                    alt={sellerName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{sellerName[0]?.toUpperCase() || 'V'}</span>
                )}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-slate-900 truncate">
                    {sellerName}
                  </h4>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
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
                <X className="w-4 h-4" />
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
                <ExternalLink className="w-3 h-3" />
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
              onOpenCustomOrderModal={() => setIsModalOrderOpen(true)}
            />
          </div>

          {/* Barra de Entrada Estilo Discord Claro */}
          <ChatInputBar
            onSendMessage={handleSendMessage}
            onOpenCustomOrderModal={() => setIsModalOrderOpen(true)}
            isCurrentUserSeller={false}
            placeholder={`Conversar com @${sellerName}`}
          />
        </div>
      )}

      {/* Modal de Pedido Personalizado */}
      <CustomOrderModal
        isOpen={isModalOrderOpen}
        onClose={() => setIsModalOrderOpen(false)}
        opensCheckout
        onSubmit={handleSendCustomOrderProposal}
        sellerName={sellerName}
      />
    </>
  );
}
