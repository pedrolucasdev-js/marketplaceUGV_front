'use client';

import React from 'react';
import { TbSearch, TbLoader2, TbBoxMultiple, TbAlertCircle, TbCircleCheck } from 'react-icons/tb';

interface ProdutoSearchBarProps {
  searchCode: string;
  setSearchCode: (val: string) => void;
  isSearching: boolean;
  searchError: string | null;
  isExistingProduct: boolean;
  currentProductId: number | null;
  currentProductTitle: string;
  onSearch: (e?: React.FormEvent) => void;
  onOpenPopupList: () => void;
  onResetForm: () => void;
}

export function ProdutoSearchBar({
  searchCode,
  setSearchCode,
  isSearching,
  searchError,
  isExistingProduct,
  currentProductId,
  currentProductTitle,
  onSearch,
  onOpenPopupList,
  onResetForm,
}: ProdutoSearchBarProps) {
  return (
    <div className="p-5 sm:p-6 rounded-xl border border-indigo-100 bg-card shadow-xs space-y-3">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Formulário de Busca por Código */}
        <form
          onSubmit={onSearch}
          className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
              <TbSearch className="w-4 h-4 text-indigo-600" />
            </div>
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Pesquisar por Código ou ID do Produto (ex: 1, 15, Sword...)"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-muted/50 border border-border text-foreground placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-ring focus:bg-card transition-all font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-60 shrink-0"
          >
            {isSearching ? (
              <>
                <TbLoader2 className="w-4 h-4 animate-spin" />
                <span>Buscando...</span>
              </>
            ) : (
              <>
                <TbSearch className="w-4 h-4" />
                <span>Pesquisar Código</span>
              </>
            )}
          </button>
        </form>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenPopupList}
            className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            title="Abre a lista dos seus produtos cadastrados"
          >
            <TbBoxMultiple className="w-4 h-4 text-violet-600" />
            <span>Listar Produtos</span>
          </button>
        </div>
      </div>

      {/* Mensagem de Erro na Busca por Código */}
      {searchError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <TbAlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Informação do Produto Carregado */}
      {isExistingProduct && currentProductId && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TbCircleCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Produto existente carregado: <strong>#{currentProductId} - {currentProductTitle}</strong>. O botão <strong>Gravar</strong> está desabilitado e o botão <strong>Alterar</strong> está liberado.
            </span>
          </div>
          <button
            type="button"
            onClick={onResetForm}
            className="text-xs text-blue-600 underline hover:text-blue-800 cursor-pointer shrink-0 font-medium"
          >
            Criar Novo Produto
          </button>
        </div>
      )}
    </div>
  );
}

