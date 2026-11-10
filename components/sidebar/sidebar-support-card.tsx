'use client';

import React from 'react';
import { MessageSquare } from 'lucide-react';
import { openJivoChat } from '@/lib/jivo';

export function SidebarSupportCard() {
  return (
    <div className="mt-auto px-2 pt-2">
      <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-100 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Atendimento Jivo
          </span>
          <span className="text-[10px] font-semibold text-emerald-600">Online</span>
        </div>
        <p className="text-[11px] text-slate-600 leading-tight">
          Tire dúvidas sobre compras, PIX e vendas com nossa equipe.
        </p>
        <button
          type="button"
          onClick={() => openJivoChat()}
          className="w-full py-2 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Abrir Chat Agora</span>
        </button>
      </div>
    </div>
  );
}
