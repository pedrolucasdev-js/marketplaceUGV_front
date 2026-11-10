'use client';

import React from 'react';
import Link from 'next/link';
import { MessageSquare, ShoppingBag } from 'lucide-react';
import { openJivoChat } from '@/lib/jivo';

export function FaqCtaBanner() {
  return (
    <section className="mt-14 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#0d1222] via-[#101426] to-[#0c101c] border border-blue-500/30 relative overflow-hidden shadow-2xl">
      <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Atendentes Disponíveis Agora</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            Ainda tem alguma dúvida ou precisa de suporte?
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
            Nossa equipe de suporte está online no chat para te atender em tempo real. Clique abaixo para abrir o chat agora mesmo!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
          <button
            onClick={() => openJivoChat()}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-blue-500/25 transition-all cursor-pointer active:scale-95"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Iniciar Chat com Suporte Jivo</span>
          </button>

          <Link
            href="/client/home"
            className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-[#141622] hover:bg-[#1a1d2c] border border-zinc-800 text-zinc-300 hover:text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-zinc-400" />
            <span>Voltar ao Marketplace</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

