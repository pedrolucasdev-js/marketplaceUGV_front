'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, X, Trash2, ArrowRight, Boxes } from 'lucide-react';
import { resolveFileUrl } from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import type { NavCartItem } from './types';

interface NavbarCartDropdownProps {
  items: NavCartItem[];
  count: number;
  onRemoveItem?: (id: number) => void;
}

export function NavbarCartDropdown({
  items,
  count,
  onRemoveItem,
}: NavbarCartDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { formatDual } = useCurrency();

  // Fecha dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalBRL = items.reduce((acc, item) => {
    const price = Number(item.product?.price) || 0;
    return acc + price * (item.quantity || 1);
  }, 0);

  const cartPricing = formatDual(totalBRL);

  return (
    <div className="relative" ref={containerRef}>
      {/* Botão Gatilho */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 border border-gray-300 dark:border-gray-800 p-2 rounded-lg bg-slate-100 dark:bg-[#141620] cursor-pointer hover:bg-slate-200 dark:hover:bg-[#1a1d2b] transition-colors"
        title="Abrir carrinho de compras"
      >
        <div className="relative">
          <ShoppingCart className="w-4 h-4 text-indigo-600 dark:text-blue-400" />
          {count > 0 && (
            <span className="absolute -top-2 -right-2 w-4 h-4 bg-indigo-600 dark:bg-blue-600 text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-xs">
              {count}
            </span>
          )}
        </div>
        <div className="hidden xl:flex flex-col text-left text-[11px] leading-tight">
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">Carrinho</span>
          <span className="font-extrabold text-slate-900 dark:text-zinc-200">
            {totalBRL > 0 ? cartPricing.primary : 'Vazio'}
          </span>
        </div>
      </button>

      {/* Mini-Gaveta Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-12 w-80 sm:w-92 rounded-2xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800 p-4 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 text-slate-900 dark:text-white">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4 text-indigo-600 dark:text-blue-400" />
              Meu Carrinho ({count})
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Lista de Itens */}
          <div className="py-3 space-y-2.5 max-h-64 overflow-y-auto no-scrollbar">
            {items.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400 dark:text-zinc-500 space-y-2">
                <ShoppingCart className="w-8 h-8 text-slate-300 dark:text-zinc-700 mx-auto" />
                <p>Seu carrinho está vazio no momento.</p>
              </div>
            ) : (
              items.map((item) => {
                const thumb = resolveFileUrl(
                  item.product?.image_front_url || item.product?.thumbnail_url || ''
                );
                return (
                  <div
                    key={item.product?.item_id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-[#0e1017] border border-slate-200 dark:border-zinc-800/80"
                  >
                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-[#141620] border border-slate-200 dark:border-zinc-800 overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={item.product?.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Boxes className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate leading-snug">
                        {item.product?.title}
                      </h4>
                      <span className="text-[11px] font-extrabold text-indigo-600 dark:text-emerald-400 block">
                        {formatDual(item.product?.price || 0).primary}
                      </span>
                    </div>
                    {onRemoveItem && (
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.item_id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Rodapé do Carrinho */}
          <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-zinc-400">Total acumulado:</span>
              <span className="text-sm font-black text-slate-900 dark:text-white">
                {cartPricing.primary}
              </span>
            </div>

            <Link
              href="/client/carrinho"
              onClick={() => setIsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Finalizar Compra</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
