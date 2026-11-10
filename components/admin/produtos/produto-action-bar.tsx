'use client';

import React from 'react';
import { Save, Edit3, Trash2, Loader2 } from 'lucide-react';

interface ProdutoActionBarProps {
  isExistingProduct: boolean;
  currentProductId: number | null;
  isSaving: boolean;
  onGravar: () => void;
  onAlterar: () => void;
  onDeleteCurrent: () => void;
}

export function ProdutoActionBar({
  isExistingProduct,
  currentProductId,
  isSaving,
  onGravar,
  onAlterar,
  onDeleteCurrent,
}: ProdutoActionBarProps) {
  return (
    <div className="p-5 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-4 z-30">
      <div className="flex items-center gap-3">
        <div
          className={`w-3.5 h-3.5 rounded-full ${
            isExistingProduct ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500 animate-pulse'
          }`}
        />
        <div className="text-xs text-slate-600">
          {isExistingProduct ? (
            <span>
              Modo: <strong className="text-blue-700">Alteração</strong> de Produto Existente (#{currentProductId}).
            </span>
          ) : (
            <span>
              Modo: <strong className="text-emerald-700">Gravação</strong> de Novo Produto.
            </span>
          )}
        </div>
      </div>

      {/* Botões: Gravar, Alterar e Excluir */}
      <div className="flex items-center gap-3 w-full sm:w-auto">
        {/* Botão 1: GRAVAR */}
        <button
          type="button"
          onClick={onGravar}
          disabled={isExistingProduct || isSaving}
          className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
            isExistingProduct || isSaving
              ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-98 cursor-pointer'
          }`}
          title={
            isExistingProduct
              ? 'Desabilitado: Este produto já existe no banco. Utilize o botão "Alterar".'
              : 'Grava um novo produto no banco de dados'
          }
        >
          {isSaving && !isExistingProduct ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Gravando...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Gravar</span>
            </>
          )}
        </button>

        {/* Botão 2: ALTERAR */}
        <button
          type="button"
          onClick={onAlterar}
          disabled={!isExistingProduct || isSaving}
          className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
            !isExistingProduct || isSaving
              ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20 active:scale-98 cursor-pointer'
          }`}
          title={
            !isExistingProduct
              ? 'Desabilitado: É um novo produto. Utilize o botão "Gravar".'
              : 'Salva as alterações no produto já cadastrado'
          }
        >
          {isSaving && isExistingProduct ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Alterando...</span>
            </>
          ) : (
            <>
              <Edit3 className="w-4 h-4" />
              <span>Alterar</span>
            </>
          )}
        </button>

        {/* Botão 3: EXCLUIR PRODUTO */}
        {isExistingProduct && currentProductId && (
          <button
            type="button"
            onClick={onDeleteCurrent}
            disabled={isSaving}
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 border border-rose-200 hover:border-rose-600 active:scale-98 cursor-pointer disabled:opacity-40"
            title="Excluir este produto do banco de dados"
          >
            <Trash2 className="w-4 h-4" />
            <span>Excluir</span>
          </button>
        )}
      </div>
    </div>
  );
}

