'use client';

import React from 'react';
import { TbBoxMultiple, TbX, TbSearch, TbLoader2, TbPhoto as ImageIcon, TbTrash } from 'react-icons/tb';
import { Product, resolveFileUrl, categoryLabel } from '@/lib/api';
import { formatBRL } from '@/lib/currency';

interface ProdutoListaModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  filterText: string;
  setFilterText: (val: string) => void;
  filteredProducts: Product[];
  onSelectProduct: (p: Product) => void;
  onDeleteProduct: (e: React.MouseEvent, p: Product) => void;
}

export function ProdutoListaModal({
  isOpen,
  onClose,
  isLoading,
  filterText,
  setFilterText,
  filteredProducts,
  onSelectProduct,
  onDeleteProduct,
}: ProdutoListaModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="max-w-3xl w-full max-h-[85vh] rounded-xl border border-border bg-white flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-foreground">
        {/* Topo do Pop-up */}
        <div className="p-5 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600">
              <TbBoxMultiple className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Meus produtos cadastrados</h3>
              <p className="text-xs text-muted-foreground">
                Selecione um produto da lista abaixo para carregar todos os dados no formulário.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <TbX className="w-5 h-5" />
          </button>
        </div>

        {/* Campo de Busca Rápida dentro do Pop-up */}
        <div className="p-4 border-b border-border bg-muted/50 shrink-0">
          <div className="relative">
            <TbSearch className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filtrar por código, título ou categoria..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-card border border-border text-xs sm:text-sm text-foreground placeholder-slate-400 focus:outline-none focus:border-ring"
            />
          </div>
        </div>

        {/* Conteúdo com a Lista de Produtos */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <TbLoader2 className="w-7 h-7 animate-spin text-indigo-600" />
              <span className="text-xs font-semibold">Consultando banco de dados...</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-xs">
              Nenhum produto cadastrado corresponde ao filtro digitado.
            </div>
          ) : (
            filteredProducts.map((p) => (
              <div
                key={p.item_id}
                onClick={() => onSelectProduct(p)}
                className="p-3 rounded-xl bg-muted/70 hover:bg-muted/90 border border-border flex items-center justify-between gap-3 cursor-pointer transition-all group shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Miniatura */}
                  <div className="w-12 h-12 rounded-lg bg-card border border-border overflow-hidden shrink-0 flex items-center justify-center">
                    {p.thumbnail_url || p.image_front_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveFileUrl(p.thumbnail_url || p.image_front_url)}
                        alt={p.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded border border-violet-200">
                        #{p.item_id}
                      </span>
                      <span className="text-sm font-semibold text-foreground group-hover:text-indigo-600 truncate transition-colors">
                        {p.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                      <span>{categoryLabel(p.category) || p.asset_type}</span>
                      <span>•</span>
                      <span className="text-emerald-600 font-semibold">
                        {formatBRL(p.price)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => onDeleteProduct(e, p)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                    title="Excluir Produto"
                  >
                    <TbTrash className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectProduct(p);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-primary hover:text-white text-indigo-700 border border-indigo-200 text-xs font-semibold transition-all cursor-pointer shadow-xs"
                  >
                    Carregar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Rodapé do Pop-up */}
        <div className="p-4 border-t border-border bg-muted/50 flex items-center justify-between text-xs text-muted-foreground shrink-0">
          <span>{filteredProducts.length} produto(s) listado(s)</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-xs font-medium cursor-pointer shadow-xs"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

