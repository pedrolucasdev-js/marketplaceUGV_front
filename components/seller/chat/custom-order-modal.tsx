'use client';

import React, { useRef, useState } from 'react';
import { TbX, TbUpload, TbCalendar, TbLoader2, TbTrash, TbSend } from 'react-icons/tb';
import { uploadImage, resolveFileUrl } from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { CustomOrderProposal } from './types';
import { usePlatformFeeCents } from '@/components/product/price-fee-summary';

interface CustomOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (proposal: CustomOrderProposal) => Promise<void>;
  sellerName: string;
  proposalToEdit?: CustomOrderProposal;
}

const CATEGORY_OPTIONS = [
  'Acessório de Cabeça',
  'Chapéu / Capacete',
  'Cabelo UGC',
  'Acessório de Ombro',
  'Acessório de Costas',
  'Roupa 3D Layered',
  'Arma / Prop',
  'Animação / Emote',
  'Avatar Completo',
  'Outro',
];

export function CustomOrderModal({
  isOpen,
  onClose,
  onSubmit,
  sellerName,
  proposalToEdit,
}: CustomOrderModalProps) {
  const [title, setTitle] = useState(proposalToEdit?.title ?? '');
  const [category, setCategory] = useState(proposalToEdit?.category ?? CATEGORY_OPTIONS[0]);
  const [budget, setBudget] = useState(String(proposalToEdit?.budget ?? 150));
  const [deadlineDays, setDeadlineDays] = useState(String(proposalToEdit?.deadlineDays ?? 7));
  const [description, setDescription] = useState(proposalToEdit?.description ?? '');
  const [referenceImages, setReferenceImages] = useState<string[]>(proposalToEdit?.referenceImages ?? []);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const submission = useRef<{ signature: string; id: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { feeCents } = usePlatformFeeCents();

  if (!isOpen) return null;

  const totalCents = Math.round(Number(budget.replace(',', '.')) * 100);
  const depositCents = Math.ceil(totalCents / 2);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (referenceImages.length >= 5) {
      setFormError('Você pode anexar no máximo 5 fotos de referência.');
      return;
    }

    setIsUploadingImage(true);
    setFormError(null);

    try {
      const file = files[0];
      const res = await uploadImage(file);
      if (res && res.url) {
        setReferenceImages((prev) => [...prev, res.url]);
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setFormError(e.message || 'Erro ao fazer upload da imagem de referência.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const removeReferenceImage = (idxToRemove: number) => {
    setReferenceImages((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim()) {
      setFormError('Informe o título do pedido.');
      return;
    }
    const numBudget = Number(budget.replace(',', '.'));
    if (isNaN(numBudget) || numBudget < 1 || numBudget > 999999.99) {
      setFormError('Informe um orçamento de pelo menos R$ 1,00.');
      return;
    }
    const numDays = parseInt(deadlineDays, 10);
    if (isNaN(numDays) || numDays <= 0) {
      setFormError('Informe um prazo em dias válido.');
      return;
    }
    if (!description.trim()) {
      setFormError('Descreva o que você deseja para este modelo 3D.');
      return;
    }

    const signature = JSON.stringify([title.trim(), category, description.trim(), numBudget, numDays, referenceImages]);
    if (submission.current?.signature !== signature) {
      submission.current = { signature, id: `prop_${Date.now()}_${Math.random().toString(36).slice(2)}` };
    }
    const proposal: CustomOrderProposal = {
      id: proposalToEdit?.id ?? submission.current.id,
      title: title.trim(),
      category,
      description: description.trim(),
      budget: numBudget,
      currency: 'BRL',
      deadlineDays: numDays,
      referenceImages,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    setIsSubmitting(true);
    setFormError(null);
    try {
      await onSubmit(proposal);
      submission.current = null;
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível enviar a proposta.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-800 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div>
              <h3 className="text-base font-bold text-slate-900">{proposalToEdit ? 'Editar proposta' : 'Pedido personalizado'}</h3>
              <p className="text-xs text-slate-500">
                Criador: <span className="text-indigo-600 font-semibold">{sellerName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <TbX className="w-5 h-5" />
          </button>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Título do Pedido */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Título do Pedido <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Armadura Celestial UGC, Foice Sombria, etc."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white"
              required
            />
          </div>

          {/* Categoria */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Categoria / Tipo de Ativo
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white"
            >
              {proposalToEdit && !CATEGORY_OPTIONS.includes(proposalToEdit.category) && (
                <option value={proposalToEdit.category}>{proposalToEdit.category}</option>
              )}
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Grid de Orçamento e Prazo */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Orçamento Sugerido (R$) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                  R$
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white font-bold"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Prazo Desejado (Dias) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <TbCalendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={deadlineDays}
                  onChange={(e) => setDeadlineDays(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white"
                  required
                />
              </div>
            </div>
          </div>

          {/* Descrição Detalhada */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Descrição & Detalhes do Modelo 3D <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique o que deseja: estilo, cores, limites de polígonos, formato de entrega (.rbxm, .fbx), etc."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white resize-none leading-relaxed"
              required
            />
          </div>

          {/* Fotos de Referência */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">
                Fotos de Referência ({referenceImages.length}/5)
              </label>
              {isUploadingImage && (
                <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-medium">
                  <TbLoader2 className="w-3 h-3 animate-spin" />
                  <span>Enviando...</span>
                </div>
              )}
            </div>

            {/* Grid de miniaturas enviadas */}
            {referenceImages.length > 0 && (
              <div className="flex items-center gap-2 mb-2 overflow-x-auto pb-1 no-scrollbar">
                {referenceImages.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="relative w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveFileUrl(imgUrl)}
                      alt="Referência"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeReferenceImage(idx)}
                      className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                      title="Remover foto"
                    >
                      <TbTrash className="w-4 h-4 text-rose-300" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {referenceImages.length < 5 && (
              <label className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-slate-100/70 transition-all cursor-pointer text-xs text-slate-600">
                <TbUpload className="w-3.5 h-3.5 text-indigo-600" />
                <span>Anexar imagem de referência</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  disabled={isUploadingImage || isSubmitting}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {Number.isFinite(totalCents) && totalCents >= 100 && (
            <p className="text-xs text-slate-600">
              Sinal de {formatBRL(depositCents / 100)} e saldo de {formatBRL((totalCents - depositCents) / 100)} quando a entrega estiver pronta. O sinal fica retido e é repassado junto com o pagamento final.
              {feeCents ? <> O cliente paga também a taxa da plataforma de {formatBRL(feeCents / 100)} junto com o sinal (total {formatBRL((totalCents + feeCents) / 100)}); você recebe {formatBRL(totalCents / 100)}.</> : null}
            </p>
          )}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isUploadingImage || isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <TbSend className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Salvando…' : proposalToEdit ? 'Salvar alterações' : 'Enviar proposta'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
