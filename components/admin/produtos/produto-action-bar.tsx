'use client';

import React from 'react';
import { TbDeviceFloppy, TbPencil, TbTrash, TbLoader2 } from 'react-icons/tb';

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
    <div className="p-5 rounded-xl border border-border bg-white/95 backdrop-blur-md shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-4 z-30">
      <div className="flex items-center gap-3">
        <div
          className={`w-3.5 h-3.5 rounded-full ${
            isExistingProduct ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500 animate-pulse'
          }`}
        />
        <div className="text-xs text-muted-foreground">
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
          className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-xs ${
            isExistingProduct || isSaving
              ? 'opacity-40 cursor-not-allowed bg-muted text-muted-foreground border border-border'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98 cursor-pointer'
          }`}
          title={
            isExistingProduct
              ? 'Desabilitado: Este produto já existe no banco. Utilize o botão "Alterar".'
              : 'Grava um novo produto no banco de dados'
          }
        >
          {isSaving && !isExistingProduct ? (
            <>
              <TbLoader2 className="w-4 h-4 animate-spin" />
              <span>Gravando...</span>
            </>
          ) : (
            <>
              <TbDeviceFloppy className="w-4 h-4" />
              <span>Gravar</span>
            </>
          )}
        </button>

        {/* Botão 2: ALTERAR */}
        <button
          type="button"
          onClick={onAlterar}
          disabled={!isExistingProduct || isSaving}
          className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-xs ${
            !isExistingProduct || isSaving
              ? 'opacity-40 cursor-not-allowed bg-muted text-muted-foreground border border-border'
              : 'bg-primary hover:bg-indigo-700 text-white active:scale-98 cursor-pointer'
          }`}
          title={
            !isExistingProduct
              ? 'Desabilitado: É um novo produto. Utilize o botão "Gravar".'
              : 'Salva as alterações no produto já cadastrado'
          }
        >
          {isSaving && isExistingProduct ? (
            <>
              <TbLoader2 className="w-4 h-4 animate-spin" />
              <span>Alterando...</span>
            </>
          ) : (
            <>
              <TbPencil className="w-4 h-4" />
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
            className="flex-1 sm:flex-none px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-xs bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 border border-rose-200 hover:border-rose-600 active:scale-98 cursor-pointer disabled:opacity-40"
            title="Excluir este produto do banco de dados"
          >
            <TbTrash className="w-4 h-4" />
            <span>Excluir</span>
          </button>
        )}
      </div>
    </div>
  );
}

