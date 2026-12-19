'use client';

import React from 'react';
import { TbSearch, TbX, TbFilter } from 'react-icons/tb';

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
    <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
      <div className="relative w-full md:max-w-md">
        <TbSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar por título, ID ou descrição..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-muted/50 border border-border rounded-lg pl-10 pr-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card transition-all"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <TbX className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
        {/* Filtro de Status */}
        <div className="flex items-center gap-1.5">
          <TbFilter className="w-3.5 h-3.5 text-muted-foreground" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-muted/50 border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:bg-card cursor-pointer transition-colors"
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
          className="bg-muted/50 border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:bg-card cursor-pointer transition-colors"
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

