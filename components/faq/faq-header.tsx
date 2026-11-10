'use client';

import React from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  ShoppingBag,
  HelpCircle,
  Search,
  X,
} from 'lucide-react';
import { openJivoChat } from '@/lib/jivo';

interface FaqHeaderProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filteredCount: number;
}

export function FaqHeader({
  searchQuery,
  setSearchQuery,
  filteredCount,
}: FaqHeaderProps) {
  return (
    <>
      {/* Top Navbar */}
      <header className="w-full bg-[#0b0d13] border-b border-[#1c1f2a] sticky top-0 z-40 px-4 sm:px-8 py-3">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/client/home" className="flex items-center gap-2.5 group">
              <div className="flex flex-col">
                <span className="font-extrabold text-sm tracking-tight text-white group-hover:text-blue-400 transition-colors leading-tight">
                  Blox Tradder
                </span>
                <span className="text-[10px] text-zinc-400 font-medium">
                  Central de Ajuda & FAQ
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => openJivoChat()}
              className="h-9 px-4 rounded-xl bg-[#0070f3] hover:bg-[#0060df] text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/25 transition-all active:scale-95 cursor-pointer"
              title="Abrir o chat do JivoChat"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Falar no Chat</span>
            </button>

            <Link
              href="/client/home"
              className="h-9 px-3.5 rounded-xl bg-[#141620] hover:bg-[#1f2230] border border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Marketplace</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden border-b border-[#1c1f2a] bg-gradient-to-b from-[#0b0d14] via-[#090b10] to-[#08090d] pt-14 pb-16 px-4 sm:px-8">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-10 right-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-3xl mx-auto text-center space-y-6 relative z-10">
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.15]">
            Como podemos te ajudar hoje?
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl mx-auto">
            Encontre respostas imediatas sobre compras de itens digitais, pagamentos, downloads imediatos e faturamento para vendedores.
          </p>

          <div className="pt-2 max-w-xl mx-auto">
            <div className="relative flex items-center w-full h-12 px-4 rounded-2xl bg-[#12141c] border border-zinc-800 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 shadow-xl transition-all">
              <Search className="w-4 h-4 text-zinc-500 shrink-0 mr-3" />
              <input
                type="text"
                placeholder="Busque por palavras-chave: cartao, pix, download, seguranca, reembolso..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs sm:text-sm text-white placeholder-zinc-500 bg-transparent outline-none pr-3"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded-md text-zinc-500 hover:text-white transition-colors cursor-pointer"
                  title="Limpar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {searchQuery && (
              <p className="text-[11px] text-zinc-400 text-left pt-2 px-1">
                Encontrados <strong className="text-blue-400">{filteredCount}</strong> resultado(s) para &quot;{searchQuery}&quot;
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

