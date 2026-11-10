'use client';

import React, { useState, useRef } from 'react';
import {
  Send,
  Plus,
  Image as ImageIcon,
  Paperclip,
  Sparkles,
  Loader2,
  X,
  FileBox,
} from 'lucide-react';
import { uploadImage, uploadModel3D, resolveFileUrl } from '@/lib/api';
import { ChatAttachment } from './types';

interface ChatInputBarProps {
  onSendMessage: (text: string, attachments: ChatAttachment[]) => void;
  onOpenCustomOrderModal: () => void;
  isCurrentUserSeller: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInputBar({
  onSendMessage,
  onOpenCustomOrderModal,
  isCurrentUserSeller,
  disabled = false,
  placeholder,
}: ChatInputBarProps) {
  const [inputText, setInputText] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Upload de Imagens / Fotos
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await uploadImage(file);
        if (res && res.url) {
          const newAtt: ChatAttachment = {
            id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            type: 'image',
            url: res.url,
            name: file.name,
            size: file.size,
            format: file.type || 'image',
          };
          setPendingAttachments((prev) => [...prev, newAtt]);
        }
      }
    } catch {
      setUploadError('Erro ao fazer upload da imagem.');
    } finally {
      setIsUploading(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  // Upload de Modelos 3D / Arquivos
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const res = await uploadModel3D(file);
      if (res && res.url) {
        const ext = file.name.split('.').pop() || 'file';
        const newAtt: ChatAttachment = {
          id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          type: 'file',
          url: res.url,
          name: file.name,
          size: file.size,
          format: ext,
        };
        setPendingAttachments((prev) => [...prev, newAtt]);
      }
    } catch {
      setUploadError('Erro ao fazer upload do modelo 3D.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSend = () => {
    if (!inputText.trim() && pendingAttachments.length === 0) return;
    onSendMessage(inputText.trim(), pendingAttachments);
    setInputText('');
    setPendingAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="bg-white border-t border-slate-200/90 p-3 sm:p-4 select-none">
      {/* Aviso de Erro de Upload */}
      {uploadError && (
        <div className="mb-2 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-rose-500 hover:text-rose-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lista de Anexos Pendentes */}
      {pendingAttachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 p-2 bg-slate-50 rounded-xl border border-slate-200/80">
          {pendingAttachments.map((att) => (
            <div
              key={att.id}
              className="relative group flex items-center gap-2 p-1.5 pr-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 shadow-2xs"
            >
              {att.type === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveFileUrl(att.url)}
                  alt={att.name}
                  className="w-8 h-8 rounded-md object-cover border border-slate-100"
                />
              ) : (
                <div className="w-8 h-8 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold">
                  <FileBox className="w-4 h-4" />
                </div>
              )}
              <span className="truncate max-w-[120px] font-medium">{att.name}</span>
              <button
                type="button"
                onClick={() => handleRemoveAttachment(att.id)}
                className="p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Remover anexo"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Inputs Ocultos de Arquivo */}
      <input
        type="file"
        ref={imageInputRef}
        accept="image/*"
        multiple
        onChange={handleImageUpload}
        className="hidden"
      />
      <input
        type="file"
        ref={fileInputRef}
        accept=".rbxm,.obj,.fbx,.zip,.rar,.blend"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Barra de Entrada estilo Discord em Tema Claro */}
      <div className="flex items-center gap-2 bg-slate-100/90 hover:bg-slate-100 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/20 border border-slate-200 rounded-2xl px-2.5 py-1.5 transition-all">
        {/* Botão + (Ações Rápidas) */}
        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          disabled={isUploading || disabled}
          className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300/90 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-40"
          title="Adicionar imagem / foto"
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
        </button>

        {/* Botão de Anexo Modelo 3D */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading || disabled}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
          title="Anexar modelo 3D (.rbxm, .obj, .zip)"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenCustomOrderModal}
          disabled={disabled}
          aria-label="Abrir formulário de proposta"
          className="shrink-0 rounded-lg p-1 text-violet-700 hover:bg-violet-100 disabled:opacity-40"
        >
          <Sparkles className="size-4" />
        </button>

        {/* Campo de Texto */}
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={placeholder || (isCurrentUserSeller ? 'Conversar com o comprador...' : 'Conversar com o vendedor...')}
          className="min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none py-1"
        />

        {/* Botão de Enviar */}
        <button
          type="button"
          onClick={handleSend}
          disabled={
            disabled ||
            isUploading ||
            (!inputText.trim() && pendingAttachments.length === 0)
          }
          className="w-8 h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white transition-all shadow-xs cursor-pointer shrink-0 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
          title="Enviar mensagem"
        >
          <Send className="w-3.5 h-3.5 translate-x-0.2" />
        </button>
      </div>
    </div>
  );
}
