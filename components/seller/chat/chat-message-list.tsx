'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import {
  Download,
  FileBox,
  FileCode,
  Smile,
  Heart,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { formatBRL } from '@/lib/currency';
import { resolveFileUrl } from '@/lib/api';
import { ChatMessage, ChatMessageSenderRole, ChatAttachment, CustomOrderProposal } from './types';
import { CustomOrderProposalCard } from './custom-order-proposal-card';
import { mergeMessages } from './chat-storage';

interface ChatMessageListProps {
  messages: ChatMessage[];
  currentUserId?: number;
  currentUserRole: ChatMessageSenderRole;
  sellerName: string;
  sellerAvatar?: string | null;
  buyerName: string;
  buyerAvatar?: string | null;
  pinnedProposalMessageId?: string;
  onUpdateProposalStatus?: (
    proposalId: string,
    status: CustomOrderProposal['status']
  ) => Promise<void>;
  onOpenCustomOrderModal?: () => void;
}

export function ChatMessageList({
  messages,
  currentUserId,
  currentUserRole,
  sellerName,
  sellerAvatar,
  buyerName,
  buyerAvatar,
  pinnedProposalMessageId,
  onUpdateProposalStatus,
}: ChatMessageListProps) {
  const scrollEndRef = useRef<HTMLDivElement>(null);

  // Garante de forma defensiva que nenhuma mensagem duplicada seja renderizada
  const uniqueMessages = useMemo(() => {
    return mergeMessages([], messages);
  }, [messages]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [uniqueMessages]);

  const formatMessageTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const formatDividerDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  // Renderizador de Anexos em Grade / Collage (Estilo da imagem)
  const renderAttachments = (attachments?: ChatAttachment[]) => {
    if (!attachments || attachments.length === 0) return null;

    const images = attachments.filter((a) => a.type === 'image');
    const files = attachments.filter((a) => a.type !== 'image');

    return (
      <div className="space-y-2 mt-2">
        {/* Imagens (Grade estilo Discord / Screenshot) */}
        {images.length === 1 && (
          <div className="max-w-md rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm bg-slate-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveFileUrl(images[0].url)}
              alt={images[0].name}
              className="w-full max-h-[380px] object-cover hover:scale-[1.01] transition-transform cursor-pointer"
              onClick={() => window.open(resolveFileUrl(images[0].url), '_blank')}
            />
          </div>
        )}

        {images.length >= 2 && (
          <div className="grid grid-cols-3 gap-2 max-w-lg rounded-2xl overflow-hidden border border-slate-200/90 p-1.5 bg-slate-50 shadow-sm">
            {/* Imagem Principal Maior à esquerda */}
            <div className="col-span-2 relative aspect-square rounded-xl overflow-hidden bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveFileUrl(images[0].url)}
                alt={images[0].name}
                className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                onClick={() => window.open(resolveFileUrl(images[0].url), '_blank')}
              />
            </div>

            {/* Imagens Secundárias empilhadas à direita */}
            <div className="col-span-1 flex flex-col gap-2">
              {images.slice(1, 3).map((img, i) => (
                <div key={i} className="relative aspect-square flex-1 rounded-xl overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveFileUrl(img.url)}
                    alt={img.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                    onClick={() => window.open(resolveFileUrl(img.url), '_blank')}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Arquivos (Modelos 3D, ZIP, etc.) */}
        {files.length > 0 && (
          <div className="space-y-1.5 max-w-sm">
            {files.map((file) => (
              <a
                key={file.id}
                href={resolveFileUrl(file.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors group text-slate-800"
              >
                <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                  {file.format === 'rbxm' || file.format === 'obj' ? (
                    <FileBox className="w-5 h-5" />
                  ) : (
                    <FileCode className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold text-slate-900 truncate block group-hover:text-indigo-600 transition-colors">
                    {file.name}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    {formatFileSize(file.size)} • Modelo 3D
                  </span>
                </div>

                <Download className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 space-y-1 bg-white text-slate-900 no-scrollbar select-text">
      {uniqueMessages.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center select-none text-slate-400">
          <p className="text-sm font-bold text-slate-700">Início da conversa</p>
          <p className="text-xs text-slate-500 max-w-xs mt-1">
            Envie mensagens de texto, referências em imagem ou modelos 3D para combinar os detalhes.
          </p>
        </div>
      )}

      {uniqueMessages.map((msg, index) => {
        const isSellerMessage = msg.senderRole === 'seller';
        const senderName = isSellerMessage ? sellerName : msg.senderName || buyerName;
        const senderAvatar = isSellerMessage ? sellerAvatar : buyerAvatar;

        // Divisor de data quando muda o dia
        const prevMsg = index > 0 ? uniqueMessages[index - 1] : null;
        const showDateDivider =
          !prevMsg ||
          new Date(prevMsg.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();

        return (
          <React.Fragment key={msg.id}>
            {showDateDivider && (
              <div className="relative flex items-center justify-center my-3 select-none">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <span className="relative px-3 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] font-semibold text-slate-500 shadow-2xs">
                  {formatDividerDate(msg.createdAt)}
                </span>
              </div>
            )}

            {/* Linha da Mensagem estilo Discord em Tema Claro */}
            <div className="group relative flex items-start gap-3.5 px-3 py-1.5 -mx-3 rounded-xl hover:bg-slate-50/80 transition-colors">
              {/* Avatar do Autor */}
              <div className="relative w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-200/80 shadow-2xs">
                {senderAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveFileUrl(senderAvatar)}
                    alt={senderName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-sm text-slate-700 bg-gradient-to-br from-indigo-100 to-slate-200">
                    {senderName[0]?.toUpperCase() || 'U'}
                  </div>
                )}
              </div>

              {/* Corpo da Mensagem */}
              <div className="flex-1 min-w-0">
                {/* Linha de Cabeçalho: Nome do Autor + Badge + Data e Hora */}
                <div className="flex items-center gap-2 select-none mb-0.5">
                  <span className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1">
                    <span>{senderName}</span>
                    {isSellerMessage && (
                      <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded-md border border-indigo-200/60 flex items-center gap-0.5">
                        <ShieldCheck className="w-3 h-3 text-indigo-500" />
                        <span>Criador</span>
                      </span>
                    )}
                  </span>

                  <span className="text-[11px] text-slate-400 font-normal">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>

                {/* Conteúdo de Texto */}
                {msg.text && (
                  <div className="text-sm text-slate-800 leading-relaxed break-words whitespace-pre-wrap">
                    {msg.text}
                  </div>
                )}

                {/* Anexos de Imagens / Arquivos */}
                {renderAttachments(msg.attachments)}

                {/* Card de Proposta de Pedido Personalizado (se houver) */}
                {msg.proposal && msg.id !== pinnedProposalMessageId && (
                  <div className="mt-3">
                    <CustomOrderProposalCard
                      proposal={msg.proposal}
                      author={senderName}
                      avatar={senderAvatar}
                      isCurrentUserSeller={currentUserRole === 'seller'}
                      onUpdateStatus={(status) =>
                        onUpdateProposalStatus?.(msg.proposal!.id, status)
                      }
                    />
                  </div>
                )}
              </div>
            </div>
            {msg.proposal?.paymentEnabled && msg.proposal.status === 'completed' && (
              <div className="flex items-center gap-2 py-2 before:h-px before:flex-1 before:bg-slate-100 after:h-px after:flex-1 after:bg-slate-100">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <Check className="size-4" /> Proposta paga · {formatBRL(msg.proposal.budget)}
                </span>
              </div>
            )}
          </React.Fragment>
        );
      })}
      <div ref={scrollEndRef} />
    </div>
  );
}
