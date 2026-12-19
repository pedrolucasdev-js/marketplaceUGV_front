'use client';

import React from 'react';
import { TbSearch, TbX } from 'react-icons/tb';

interface NavbarSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  placeholder?: string;
  className?: string;
}

export function NavbarSearch({
  value,
  onChange,
  onSubmit,
  placeholder = 'Buscar cabelos, acessórios, asas, veículos 3D ou criadores...',
  className = '',
}: NavbarSearchProps) {
  return (
    <form onSubmit={onSubmit} className={`relative ${className}`}>
      <div className="flex items-center w-full h-11 rounded-2xl bg-slate-100 dark:bg-[#12141c] border border-slate-300 dark:border-zinc-800 focus-within:border-indigo-600 dark:focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:focus-within:ring-blue-500/20 transition-all overflow-hidden shadow-inner">
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 bg-transparent px-3.5 outline-none"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer mr-1"
            title="Limpar pesquisa"
          >
            <TbX className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="submit"
          className="h-9 px-4 mr-1 rounded-xl bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 shrink-0 cursor-pointer hover:bg-blue-600"
        >
          <TbSearch className="w-4 h-4" />
          <span className="hidden xl:inline">Buscar</span>
        </button>
      </div>
    </form>
  );
}
