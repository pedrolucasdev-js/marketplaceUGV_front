'use client';

import React from 'react';
import {
  FileQuestion,
  ChevronDown,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { openJivoChat } from '@/lib/jivo';
import { FaqItem } from './types';

interface FaqAccordionListProps {
  items: FaqItem[];
  openItems: Record<string, boolean>;
  onToggleItem: (id: string) => void;
  feedback: Record<string, 'yes' | 'no'>;
  onFeedback: (id: string, type: 'yes' | 'no') => void;
  onClearFilter: () => void;
}

export function FaqAccordionList({
  items,
  openItems,
  onToggleItem,
  feedback,
  onFeedback,
  onClearFilter,
}: FaqAccordionListProps) {
  if (items.length === 0) {
    return (
      <div className="py-16 text-center space-y-4 rounded-2xl bg-[#10121a] border border-zinc-800/80 mt-4">
        <FileQuestion className="w-12 h-12 text-zinc-600 mx-auto" />
        <h3 className="text-base font-bold text-white">Nenhuma resposta encontrada</h3>
        <p className="text-xs text-zinc-400 max-w-sm mx-auto">
          Não encontramos nenhuma pergunta com o termo pesquisado. Deseja conversar diretamente com nosso atendente no chat?
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <button
            onClick={onClearFilter}
            className="px-4 py-2 rounded-xl bg-[#1a1d28] hover:bg-[#222634] text-xs font-semibold text-zinc-200 transition-colors"
          >
            Limpar Busca
          </button>
          <button
            onClick={() => openJivoChat()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/20 cursor-pointer"
          >
            Falar com Atendente no Chat
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 mt-4">
      {items.map((faq) => {
        const isOpen = !!openItems[faq.id];
        return (
          <div
            key={faq.id}
            className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
              isOpen
                ? 'bg-[#10121a] border-blue-500/40 shadow-lg shadow-blue-500/5'
                : 'bg-[#0d0f17] border-zinc-800/80 hover:border-zinc-700'
            }`}
          >
            {/* Cabeçalho da Pergunta */}
            <button
              onClick={() => onToggleItem(faq.id)}
              className="w-full p-4 sm:p-5 flex items-start justify-between gap-4 text-left cursor-pointer group"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20">
                    {faq.categoryLabel}
                  </span>
                  {faq.popular && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      Mais Frequente
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-blue-300 transition-colors">
                  {faq.question}
                </h3>
              </div>

              <div
                className={`w-8 h-8 rounded-xl bg-[#141622] border border-zinc-800 text-zinc-400 group-hover:text-white flex items-center justify-center shrink-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 bg-blue-600/20 text-blue-400 border-blue-500/30' : ''
                }`}
              >
                <ChevronDown className="w-4 h-4" />
              </div>
            </button>

            {/* Resposta Expansível */}
            {isOpen && (
              <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-zinc-800/60 animate-in fade-in duration-150">
                <div className="py-2">{faq.answer}</div>

                {/* Feedback interativo */}
                <div className="mt-4 pt-3 border-t border-zinc-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-zinc-500">
                  <span>Esta resposta foi útil para você?</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onFeedback(faq.id, 'yes')}
                      disabled={!!feedback[faq.id]}
                      className={`px-3 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        feedback[faq.id] === 'yes'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span>Sim</span>
                    </button>
                    <button
                      onClick={() => onFeedback(faq.id, 'no')}
                      disabled={!!feedback[faq.id]}
                      className={`px-3 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        feedback[faq.id] === 'no'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                      }`}
                    >
                      <ThumbsDown className="w-3 h-3" />
                      <span>Não</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

