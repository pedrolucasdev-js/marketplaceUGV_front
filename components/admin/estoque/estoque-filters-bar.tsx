'use client';

import React from 'react';
import { Search, X, Filter } from 'lucide-react';

interface EstoqueFiltersBarProps {
  search: string;
  setSearch: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  assetTypeFilter: string;
  setAssetTypeFilter: (val: string) => void;
}

export function EstoqueFiltersBar({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  assetTypeFilter,
  setAssetTypeFilter,
}: EstoqueFiltersBarProps) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
      <div className="relative w-full md:max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Buscar por título, ID ou descrição..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
        {/* Filtro de Status */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer transition-colors"
          >
            <option value="all">Todos os Status</option>
            <option value="published">Publicados (Em Estoque)</option>
            <option value="draft">Rascunhos (Pausados)</option>
            <option value="pending_review">Em Análise</option>
            <option value="archived">Arquivados</option>
          </select>
        </div>

        {/* Filtro de Categoria */}
        <select
          value={assetTypeFilter}
          onChange={(e) => setAssetTypeFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer transition-colors"
        >
          <option value="all">Todas as Categorias</option>
          <option value="hat">Chapéus / Headwear</option>
          <option value="shirt">Camisas / Roupas</option>
          <option value="pants">Calças / Roupas</option>
          <option value="accessory">Acessórios</option>
          <option value="gear">Equipamentos</option>
          <option value="other">Outros Modelos</option>
        </select>
      </div>
    </div>
  );
}

