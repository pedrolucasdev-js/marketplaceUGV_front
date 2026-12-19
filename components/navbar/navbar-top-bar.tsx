'use client';

import React from 'react';
import Link from 'next/link';
import { TbSun, TbMoon, TbHelpCircle } from 'react-icons/tb';
import { useTheme } from '@/context/theme-context';
import { CurrencySwitcher } from '@/components/currency/currency-switcher';
import { TOP_BAR_ANNOUNCEMENT } from './constants';

export function NavbarTopBar() {
  const { toggleTheme, isDark } = useTheme();

  return (
    <div className="w-full bg-slate-900 dark:bg-[#07080c] text-slate-300 dark:text-zinc-400 border-b border-slate-800 dark:border-[#181a24] text-[11px] px-3 sm:px-6 py-1.5 transition-colors">
      <div className="max-w-[1580px] mx-auto flex items-center justify-between gap-3">
        {/* Anúncio / Garantia */}
        <div className="flex items-center gap-3 truncate">
          <span className="hidden md:inline text-slate-600 dark:text-zinc-700">|</span>
          <span className="hidden md:inline truncate">{TOP_BAR_ANNOUNCEMENT}</span>
        </div>

        {/* Ações: Tema, Moeda e Ajuda */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0 font-medium">
          {/* Alternar Tema */}
          <button
            type="button"
            onClick={toggleTheme}
            className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-slate-200 dark:text-zinc-200 border border-slate-700 dark:border-zinc-800 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            title={isDark ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}
          >
            {isDark ? (
              <>
                <TbSun className="w-3.5 h-3.5 text-amber-400 animate-in spin-in-180 duration-300" />
                <span className="hidden sm:inline text-[10px] font-bold">Modo Claro</span>
              </>
            ) : (
              <>
                <TbMoon className="w-3.5 h-3.5 text-indigo-400 animate-in spin-in-180 duration-300" />
                <span className="hidden sm:inline text-[10px] font-bold">Modo Escuro</span>
              </>
            )}
          </button>

          {/* Seletor de Moeda */}
          <CurrencySwitcher />

          {/* Central de Ajuda */}
          <Link
            href="/faq"
            className="hidden sm:flex items-center gap-1 hover:text-white transition-colors"
            title="Perguntas Frequentes e Suporte"
          >
            <TbHelpCircle className="w-3 h-3 text-indigo-400" />
            <span>Ajuda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
