'use client';

import { useChatInbox } from '@/components/seller/chat/chat-inbox';
import { requestChatSync, startChatSync } from '@/components/seller/chat/chat-sync';
import { changeBackendChatProposal } from '@/lib/api';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { TbUsers, TbArrowLeft, TbSearch, TbTrash, TbRefresh, TbCreditCard, TbExternalLink, TbStar, TbWorld, TbAdjustmentsHorizontal } from 'react-icons/tb';
import { CustomOrderProposalCard } from '@/components/seller/chat/custom-order-proposal-card';
import { useAuth } from '@/context/auth-context';
import {
  ChatMessage,
  ChatAttachment,
  CustomOrderProposal,
  ChatConversationSummary,
  fetchConversationsListAsync,
  fetchMessagesAsync,
  saveMessage,
  deleteConversation,
  updateProposalStatus,
  subscribeToRealtimeChat,
  mergeMessages,
  syncChatMessages,
  ChatMessageList,
  ChatInputBar,
  CustomOrderModal,
} from '@/components/seller/chat';

export default function AdminConversationsPage() {
  const { user, isAuthenticated } = useAuth();
  const currentSellerId = user?.user_id;
  const currentSellerName = user?.username || 'Você (Criador)';
  const currentSellerAvatar = user?.avatar_url ?? undefined;
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [chatSearchTerm, setChatSearchTerm] = useState('');
  const [isModalOrderOpen, setIsModalOrderOpen] = useState(false);
  const [editingProposal, setEditingProposal] = useState<{ conversationId: string; proposal: CustomOrderProposal }>();
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  // Informações completas do cliente ativo no chat (incluindo total de compras)
  const [clientInfo, setClientInfo] = useState<import('@/lib/api').ClientChatInfo | null>(null);
  const [isLoadingClientInfo, setIsLoadingClientInfo] = useState(false);

  const { conversations: inboxConversations } = useChatInbox();

  useEffect(() => {
    if (!isAuthenticated || !currentSellerId) return;
    setConversations(inboxConversations);
    setSelectedConversationId((previous) =>
      inboxConversations.some(conversation => conversation.conversationId === previous)
        ? previous
        : inboxConversations[0]?.conversationId ?? null
    );
  }, [currentSellerId, inboxConversations, isAuthenticated]);

  // 2. Sincronização das mensagens da conversa selecionada
  useEffect(() => {
    if (!isAuthenticated || !selectedConversationId) return;

    let isCancelled = false;

    const refreshMessages = () => fetchMessagesAsync(selectedConversationId)
      .then((remote) => {
        if (!isCancelled) {
          setMessages((prev) => syncChatMessages(prev, remote, selectedConversationId));
        }
      })
      .catch(() => {
        // Falha tratada silenciosamente sem poluir console
      });
    const stopSync = startChatSync(refreshMessages, 5000, selectedConversationId);

    // Busca dados reais do cliente (inclusive quantidade de compras na plataforma)
    const conv = conversations.find((c) => c.conversationId === selectedConversationId);
    if (conv?.clientId) {
      setIsLoadingClientInfo(true);
      import('@/lib/api')
        .then(({ getClientChatInfo }) => getClientChatInfo(conv.clientId))
        .then((res) => {
          if (!isCancelled && res.data) {
            setClientInfo(res.data);
          }
        })
        .catch(() => {
          if (!isCancelled) setClientInfo(null);
        })
        .finally(() => {
          if (!isCancelled) setIsLoadingClientInfo(false);
        });
    } else {
      setClientInfo(null);
    }

    const unsubscribe = subscribeToRealtimeChat(
      selectedConversationId,
      (newMsg, isNew) => {
        if (isCancelled) return;
        setMessages((prev) => mergeMessages(prev, [newMsg]));
        setConversations((prev) =>
          prev.map((c) =>
            c.conversationId === selectedConversationId
              ? {
                ...c,
                lastMessage: isNew ? newMsg.text || 'Anexo' : c.lastMessage,
                lastMessageAt: isNew ? newMsg.createdAt : c.lastMessageAt,
                proposal: newMsg.proposal || c.proposal,
              }
              : c
          )
        );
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
      stopSync();
      unsubscribe();
    };
  }, [selectedConversationId, isAuthenticated]);

  const handleManualRefresh = useCallback(async () => {
    if (!isAuthenticated || !currentSellerId) return;
    setIsLoadingConversations(true);
    try {
      const remote = await fetchConversationsListAsync(currentSellerId);
      if (remote && remote.length > 0) {
        setConversations(remote);
      }
      if (selectedConversationId) {
        const msgs = await fetchMessagesAsync(selectedConversationId);
        if (msgs && msgs.length > 0) {
          setMessages(msgs);
        }
      }
    } finally {
      setIsLoadingConversations(false);
    }
  }, [currentSellerId, selectedConversationId, isAuthenticated]);

  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.conversationId === selectedConversationId) || null;
  }, [conversations, selectedConversationId]);

  const filteredConversations = useMemo(() => {
    if (!searchTerm.trim()) return conversations;
    const q = searchTerm.toLowerCase();
    return conversations.filter(
      (c) =>
        c.clientName.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q) ||
        c.proposal?.title.toLowerCase().includes(q)
    );
  }, [conversations, searchTerm]);

  const displayMessages = useMemo(() => {
    const conversationMessages = messages.filter((message) => message.conversationId === selectedConversationId);
    if (!chatSearchTerm.trim()) return conversationMessages;
    const q = chatSearchTerm.toLowerCase();
    return conversationMessages.filter(
      (m) =>
        m.text?.toLowerCase().includes(q) ||
        m.proposal?.title.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q)
    );
  }, [messages, chatSearchTerm, selectedConversationId]);

  const handleSendMessage = (text: string, attachments: ChatAttachment[]) => {
    if (!currentSellerId || !selectedConversationId) return;

    const newMessage: ChatMessage = {
      id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      conversationId: selectedConversationId,
      senderId: currentSellerId,
      senderName: currentSellerName,
      senderRole: 'seller',
      text: text || undefined,
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: new Date().toISOString(),
    };

    saveMessage(newMessage, {
      receiverId: activeConversation?.clientId,
      receiverName: activeConversation?.clientName,
    });
    setMessages((prev) => mergeMessages(prev, [newMessage]));
    setConversations((prev) =>
      prev.map((c) =>
        c.conversationId === selectedConversationId
          ? {
            ...c,
            lastMessage: text || (attachments.length > 0 ? `📎 ${attachments[0]?.name || 'Anexo'}` : 'Mensagem enviada'),
            lastMessageAt: newMessage.createdAt,
          }
          : c
      )
    );
  };

  const handleSendProposal = async (proposal: CustomOrderProposal) => {
    if (!currentSellerId || !selectedConversationId) return;
    const newMessage: ChatMessage = {
      id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      conversationId: selectedConversationId,
      senderId: currentSellerId,
      senderName: currentSellerName,
      senderRole: 'seller',
      text: `✨ Proposta de pedido enviada pelo criador: "${proposal.title}"`,
      proposal,
      createdAt: new Date().toISOString(),
    };

    const saved = await saveMessage(newMessage, {
      receiverId: activeConversation?.clientId,
      receiverName: activeConversation?.clientName,
    });
    if (!saved?.proposal) throw new Error('A proposta não foi confirmada.');
    setMessages((prev) => mergeMessages(prev, [saved]));
    setConversations((prev) =>
      prev.map((c) =>
        c.conversationId === selectedConversationId
          ? {
            ...c,
            lastMessage: `✨ Proposta: ${proposal.title}`,
            lastMessageAt: saved.createdAt,
            proposal: saved.proposal,
          }
          : c
      )
    );
  };

  const handleEditProposal = (proposal: CustomOrderProposal) => {
    if (!selectedConversationId) return;
    setEditingProposal({ conversationId: selectedConversationId, proposal });
    setIsModalOrderOpen(true);
  };

  const handleOpenNewProposal = () => {
    setEditingProposal(undefined);
    setIsModalOrderOpen(true);
  };

  const handleSubmitProposal = async (proposal: CustomOrderProposal) => {
    if (!editingProposal) return handleSendProposal(proposal);
    const { conversationId, proposal: original } = editingProposal;
    await changeBackendChatProposal(conversationId, original.id, proposal);
    requestChatSync(conversationId);
  };

  const handleDeleteProposal = async (proposalId: string) => {
    if (!selectedConversationId) return;
    await changeBackendChatProposal(selectedConversationId, proposalId);
    setMessages(previous => previous.filter(message =>
      message.conversationId !== selectedConversationId || message.proposal?.id !== proposalId
    ));
    requestChatSync(selectedConversationId);
  };

  const handleUpdateStatus = async (
    proposalId: string,
    status: CustomOrderProposal['status'] | 'approved'
  ) => {
    if (!selectedConversationId) return;

    const updatedStatus = await updateProposalStatus(selectedConversationId, proposalId, status);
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
    setConversations((prev) =>
      prev.map((c) =>
        c.conversationId === selectedConversationId && c.proposal?.id === proposalId
          ? {
            ...c,
            proposal: {
              ...c.proposal,
              status: updatedStatus,
            },
          }
          : c
      )
    );
  };

  const handleDeleteConversation = async (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    if (confirm('Deseja excluir esta conversa do seu painel?')) {
      try {
        await deleteConversation(conversationId);
      } catch (error) {
        window.alert(error instanceof Error ? error.message : 'Não foi possível excluir a conversa.');
        return;
      }
      setConversations((prev) => prev.filter((c) => c.conversationId !== conversationId));
      if (selectedConversationId === conversationId) {
        setSelectedConversationId(null);
        setMessages([]);
      }
    }
  };

  const handleSelectConversation = (convId: string) => {
    setIsModalOrderOpen(false);
    setEditingProposal(undefined);
    setSelectedConversationId(convId);
  };

  const latestProposalMessage = messages.findLast((message) =>
    message.conversationId === selectedConversationId && message.proposal
  );

  if (!isAuthenticated) return null;

  return (
    <div className="h-[calc(100dvh-3.25rem)] p-4 sm:p-6 md:h-dvh min-h-0 flex flex-col">
      <div className="flex-1 w-full max-w-7xl mx-auto rounded-xl border border-border bg-card text-card-foreground flex overflow-hidden">
        <div className={`w-full sm:w-56 xl:w-[19%] border-r border-border shrink-0 flex-col ${activeConversation ? 'hidden sm:flex' : 'flex'}`}>
          {/* Topo / Campo de Busca */}
          <div className="p-3 border-b border-border">
            <div className="relative flex h-8 items-center rounded-lg border border-input bg-background px-2.5 shadow-xs">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Encontre ou comece uma conversa"
                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden"
              />
              <TbSearch className="w-3.5 h-3.5 text-muted-foreground shrink-0 ml-1.5" />
            </div>
          </div>

          {/* Cabeçalho Mensagens Diretas */}
          <div className="px-2 sm:px-3 pt-3 pb-1.5 flex flex-wrap items-center justify-between text-[10px] sm:text-[11px] font-semibold text-muted-foreground ">
            <span>Mensagens diretas</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isLoadingConversations}
                className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Sincronizar"
              >
                <TbRefresh className={`w-3.5 h-3.5 ${isLoadingConversations ? 'animate-spin text-emerald-600' : ''}`} />
              </button>
            </div>
          </div>

          {/* Lista de Contatos / DMs */}
          <div className="flex-1 overflow-y-auto px-2 space-y-0.5 no-scrollbar">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground text-xs">
                Nenhuma conversa direta aberta.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.conversationId === selectedConversationId;

                return (
                  <div
                    key={conv.conversationId}
                    onClick={() => handleSelectConversation(conv.conversationId)}
                    className={`px-1 sm:px-2.5 py-2 rounded-lg cursor-pointer transition-all flex items-center gap-2.5 relative group ${isSelected
                      ? 'bg-muted text-foreground font-medium'
                      : 'text-foreground hover:bg-muted/60 hover:text-foreground'
                      }`}
                  >
                    {/* Avatar do Contato com indicador online */}
                    <div className="relative shrink-0">
                      <div className="w-8 h-8 rounded-full bg-muted text-foreground flex items-center justify-center font-semibold text-xs ring-1 ring-border overflow-hidden">
                        {conv.clientAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={conv.clientAvatar} alt={conv.clientName} className="w-full h-full object-cover" />
                        ) : (
                          conv.clientName[0]?.toUpperCase() || 'C'
                        )}
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                    </div>

                    {/* Dados do Contato */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold truncate flex items-center gap-1 text-foreground">
                          {conv.clientName}
                          {conv.proposal && <span className="text-amber-500 text-[10px]">⭐</span>}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-normal shrink-0">
                          {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {conv.lastMessage || 'Clique para conversar'}
                      </p>
                    </div>

                    {/* Botão de Excluir */}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(e, conv.conversationId)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer shrink-0"
                      title="Fechar conversa"
                    >
                      <TbTrash className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* COLUNA 2: Centro (Área de Mensagens Discord Claro + Proposta Integrada) */}
        <div className={`flex-1 flex-col bg-card min-w-0 relative ${activeConversation ? 'flex' : 'hidden sm:flex'}`}>
          {activeConversation ? (
            <>
              {/* Cabeçalho do chat */}
              <div className="min-h-14 py-2 px-3 sm:px-4 bg-card border-b border-border flex items-center justify-between gap-3 shrink-0">
                {/* Nome do Contato */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <button type="button" onClick={() => setSelectedConversationId(null)} aria-label="Voltar às conversas" className="rounded-md p-1 text-muted-foreground hover:bg-muted sm:hidden">
                    <TbArrowLeft className="size-4" />
                  </button>
                  <div className="relative shrink-0">
                    <div className="w-8 h-8 rounded-full bg-muted text-foreground flex items-center justify-center font-semibold text-xs ring-1 ring-border overflow-hidden">
                      {activeConversation.clientAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={activeConversation.clientAvatar} alt={activeConversation.clientName} className="w-full h-full object-cover" />
                      ) : (
                        activeConversation.clientName[0]?.toUpperCase() || 'C'
                      )}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-500 border border-white rounded-full" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate leading-tight flex items-center gap-1.5">
                      <span>{activeConversation.clientName}</span>
                      <span className="text-emerald-500 text-xs" title="Verificado">🛡️</span>
                    </h3>
                  </div>
                </div>

                {/* Ações da Direita: Solicitar Pagamento & Busca */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenNewProposal}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted hover:bg-muted border border-border text-xs font-semibold text-foreground transition-colors cursor-pointer shadow-2xs"
                  >
                    <TbCreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Enviar proposta</span>
                  </button>

                  <div className="relative hidden md:flex items-center bg-muted rounded-lg px-2.5 py-1 border border-border">
                    <input
                      type="text"
                      value={chatSearchTerm}
                      onChange={(e) => setChatSearchTerm(e.target.value)}
                      placeholder={`Buscar ${activeConversation.clientName}`}
                      className="bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden w-28 lg:w-36"
                    />
                    <TbSearch className="w-3 h-3 text-muted-foreground shrink-0 ml-1" />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRightSidebar((prev) => !prev)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                    title="Alternar Perfil do Criador"
                  >
                    <TbAdjustmentsHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {latestProposalMessage?.proposal && (
                <div className="shrink-0 px-3 pt-3 sm:px-6 sm:pt-5">
                  <CustomOrderProposalCard
                    key={latestProposalMessage.id}
                    proposal={latestProposalMessage.proposal}
                    author={latestProposalMessage.senderName}
                    avatar={latestProposalMessage.senderRole === 'seller' ? currentSellerAvatar : activeConversation.clientAvatar}
                    isCurrentUserSeller
                    onUpdateStatus={(status) => handleUpdateStatus(latestProposalMessage.proposal!.id, status)}
                    onEdit={latestProposalMessage.senderId === currentSellerId ? handleEditProposal : undefined}
                    onDelete={latestProposalMessage.senderId === currentSellerId ? handleDeleteProposal : undefined}
                  />
                </div>
              )}
              <div className="flex-1 overflow-hidden flex flex-col bg-card">
                <ChatMessageList
                  messages={displayMessages}
                  currentUserId={currentSellerId}
                  currentUserRole="seller"
                  sellerName={currentSellerName}
                  sellerAvatar={currentSellerAvatar}
                  buyerName={activeConversation.clientName}
                  buyerAvatar={activeConversation.clientAvatar}
                  pinnedProposalMessageId={latestProposalMessage?.id}
                  onUpdateProposalStatus={handleUpdateStatus}
                  onEditProposal={handleEditProposal}
                  onDeleteProposal={handleDeleteProposal}
                />
              </div>
              <ChatInputBar
                onSendMessage={handleSendMessage}
                onOpenCustomOrderModal={handleOpenNewProposal}
                isCurrentUserSeller={true}
                placeholder={`Conversar com @${activeConversation.clientName}`}
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-muted/50">
              <h2 className="text-xl font-semibold text-foreground mb-1">
                Chat de Pedidos & Criações
              </h2>
              <p className="text-xs text-muted-foreground max-w-sm leading-relaxed mb-6">
                Selecione uma conversa ao lado para acompanhar o progresso das criações 3D, enviar orçamentos ou solicitar pagamentos aos clientes.
              </p>
            </div>
          )}
        </div>

        {showRightSidebar && (
          <div className="hidden lg:flex w-64 xl:w-[19%] border-l border-border flex-col overflow-y-auto no-scrollbar shrink-0">
            <div className="p-4 border-b border-border">
              <div className="bg-card rounded-xl p-3.5 border border-border shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-linear-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white flex items-center justify-center font-semibold text-base shadow-xs shrink-0 overflow-hidden ring-2 ring-indigo-100">
                    {activeConversation?.clientAvatar || clientInfo?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeConversation?.clientAvatar || clientInfo?.avatar_url || ''}
                        alt={activeConversation?.clientName || 'Cliente'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      activeConversation?.clientName?.[0]?.toUpperCase() || 'C'
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {activeConversation?.clientName || 'Cliente'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      @{clientInfo?.username || activeConversation?.clientName?.toLowerCase().replace(/\s+/g, '') || 'cliente'}
                    </p>
                  </div>
                </div>

                {clientInfo?.email && (
                  <p className="text-[11px] text-muted-foreground mt-2.5 truncate flex items-center gap-1">
                    <TbWorld className="w-3 h-3 text-muted-foreground" />
                    <span>{clientInfo.email}</span>
                  </p>
                )}

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-2 pt-2 border-t border-border">
                  <TbUsers className="w-3 h-3 text-muted-foreground" />
                  <span>
                    Membro desde {clientInfo?.created_at ? new Date(clientInfo.created_at).toLocaleDateString() : 'recentemente'}
                  </span>
                </div>
              </div>
            </div>

            {/* Painel de Métricas do Cliente na Plataforma */}
            <div className="p-4 border-b border-border">
              <h5 className="text-[11px] font-semibold text-muted-foreground mb-2.5">
                Histórico na Plataforma
              </h5>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg bg-card border border-border shadow-2xs">
                  <div className="text-[10px] font-medium text-muted-foreground flex items-center justify-between">
                    <span>Compras</span>
                    <TbCreditCard className="w-3 h-3 text-indigo-500" />
                  </div>
                  <div className="text-base font-semibold text-foreground mt-1">
                    {isLoadingClientInfo ? '...' : `${clientInfo?.stats?.orders_count ?? 0} pedidos`}
                  </div>
                  <span className="text-[9px] text-emerald-600 font-semibold">Itens adquiridos</span>
                </div>

                <div className="p-2.5 rounded-lg bg-card border border-border shadow-2xs">
                  <div className="text-[10px] font-medium text-muted-foreground flex items-center justify-between">
                    <span>Total Gasto</span>
                    <TbStar className="w-3 h-3 text-amber-500" />
                  </div>
                  <div className="text-base font-semibold text-foreground mt-1">
                    {isLoadingClientInfo
                      ? '...'
                      : (clientInfo?.stats?.total_spent ?? 0).toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      })}
                  </div>
                  <span className="text-[9px] text-muted-foreground font-normal">Valor investido</span>
                </div>
              </div>

              {/* Pedidos Personalizados */}
              <div className="mt-2 p-2.5 rounded-lg bg-card border border-border text-xs text-foreground space-y-1 shadow-2xs">
                <div className="flex items-center justify-between font-semibold text-foreground text-[11px]">
                  <span>Encomendas / Custom Orders</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 font-semibold text-[10px]">
                    {clientInfo?.stats?.custom_orders_count ?? 0}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-tight">
                  Propostas e orçamentos combinados em tempo real diretamente com criadores.
                </p>
              </div>
            </div>

            {/* Bio / Observações do Cliente */}
            <div className="p-4 border-b border-border">
              <h5 className="text-[11px] font-semibold text-muted-foreground mb-2">
                Sobre o Cliente
              </h5>
              <div className="p-2.5 rounded-lg bg-card border border-border text-xs text-muted-foreground leading-relaxed shadow-2xs">
                {clientInfo?.bio ? (
                  clientInfo.bio
                ) : (
                  <span className="text-muted-foreground italic">
                    Cliente verificado na plataforma de vendas UGC.
                  </span>
                )}
              </div>
            </div>

            {/* Botão de Rodapé: Ver Perfil Completo do Cliente */}
            <div className="p-4 border-t border-border bg-card">
              <Link
                href={activeConversation ? `/client/vendedor/${activeConversation.clientId}` : '/client/perfil'}
                className="w-full h-8 rounded-lg bg-primary hover:bg-indigo-700 text-primary-foreground text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
              >
                <span>Ver Perfil do Cliente</span>
                <TbExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Pedido Personalizado */}
      <CustomOrderModal
        key={editingProposal?.proposal.id ?? selectedConversationId ?? 'new'}
        isOpen={isModalOrderOpen && Boolean(selectedConversationId) && (!editingProposal || editingProposal.conversationId === selectedConversationId)}
        onClose={() => {
          setIsModalOrderOpen(false);
          setEditingProposal(undefined);
        }}
        onSubmit={handleSubmitProposal}
        sellerName={currentSellerName}
        proposalToEdit={editingProposal?.proposal}
      />
    </div>
  );
}
