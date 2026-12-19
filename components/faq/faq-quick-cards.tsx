'use client';

import React from 'react';
import { TbHeadphones, TbMessage, TbBolt, TbArrowRight, TbPalette } from 'react-icons/tb';
import { openJivoChat } from '@/lib/jivo';
import { FaqCategory } from './types';

interface FaqQuickCardsProps {
  onSelectCategory: (cat: FaqCategory) => void;
}

export function FaqQuickCards({ onSelectCategory }: FaqQuickCardsProps) {
  return (
    <section className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 -mt-8 relative z-20">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Chat Jivo Ao Vivo */}
        <div className="p-5 rounded-2xl bg-[#10131d] border border-blue-500/30 hover:border-blue-500/60 transition-all shadow-xl space-y-3 group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
              <TbHeadphones className="w-5 h-5" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online Agora
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
              Atendimento ao Vivo (Jivo)
            </h3>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Fale com um operador humano para tirar dúvidas sobre pedidos, pagamentos ou suporte técnico.
            </p>
          </div>
          <button
            onClick={() => openJivoChat()}
            className="w-full py-2.5 px-3 rounded-xl bg-[#0070f3] hover:bg-[#0060df] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-600/20 cursor-pointer"
          >
            <TbMessage className="w-3.5 h-3.5" />
            <span>Iniciar Chat com Suporte</span>
          </button>
        </div>

        {/* Card 2: Pagamentos & PIX */}
        <div className="p-5 rounded-2xl bg-[#10131d] border border-zinc-800 hover:border-zinc-700 transition-all shadow-xl space-y-3 group">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
            <TbBolt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
              PIX & Aprovação Imediata
            </h3>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Entenda como nosso webhook bancário valida pagamentos em segundos e libera suas compras.
            </p>
          </div>
          <button
            onClick={() => onSelectCategory('compras')}
            className="w-full py-2.5 px-3 rounded-xl bg-[#161824] hover:bg-[#1e2232] border border-zinc-700/80 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Ver Dúvidas de Pagamento</span>
            <TbArrowRight className="w-3.5 h-3.5 text-zinc-400" />
          </button>
        </div>

        {/* Card 3: Criadores UGC */}
        <div className="p-5 rounded-2xl bg-[#10131d] border border-zinc-800 hover:border-zinc-700 transition-all shadow-xl space-y-3 group">
          <div className="w-10 h-10 rounded-xl bg-violet-600/15 border border-violet-500/30 text-violet-400 flex items-center justify-center">
            <TbPalette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white group-hover:text-violet-400 transition-colors">
              Vender como Criador UGC
            </h3>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Repasse líquido de 97,5% via PIX, painel de faturamento e upload simplificado de modelos 3D.
            </p>
          </div>
          <button
            onClick={() => onSelectCategory('criadores')}
            className="w-full py-2.5 px-3 rounded-xl bg-[#161824] hover:bg-[#1e2232] border border-zinc-700/80 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Dúvidas para Vendedores</span>
            <TbArrowRight className="w-3.5 h-3.5 text-zinc-400" />
          </button>
        </div>
      </div>
    </section>
  );
}

