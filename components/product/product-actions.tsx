'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShoppingCart,
  Zap,
  Heart,
  Plus,
  Minus,
  Edit3,
  Check,
  ShieldAlert,
} from 'lucide-react';
import { Product } from '@/lib/api';
import { useAuth } from '@/context/auth-context';

interface ProductActionsProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onEditProduct?: () => void;
  onShowToast: (message: string) => void;
  onCartUpdated?: (newCount: number) => void;
}

export function ProductActions({
  product,
  isFavorite,
  onToggleFavorite,
  onEditProduct,
  onShowToast,
  onCartUpdated,
}: ProductActionsProps) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [isAddedAnimation, setIsAddedAnimation] = useState(false);

  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const handleAddToCart = (redirectAfter = false) => {
    if (!isAuthenticated) {
      onShowToast('Faça login com sua conta para adicionar itens ao carrinho!');
      setTimeout(() => {
        router.push(`/auth/login?redirect=/client/produtos/${product.item_id}`);
      }, 1000);
      return;
    }

    try {
      const currentCart = JSON.parse(
        localStorage.getItem('ugc_user_cart') || '[]'
      );
      const existingIndex = currentCart.findIndex(
        (it: { product: { item_id: number } }) => it.product.item_id === product.item_id
      );

      if (existingIndex >= 0) {
        currentCart[existingIndex].quantity =
          (currentCart[existingIndex].quantity || 1) + quantity;
      } else {
        currentCart.push({ product, quantity });
      }

      localStorage.setItem('ugc_user_cart', JSON.stringify(currentCart));
      const totalCount = currentCart.reduce(
        (acc: number, it: { quantity?: number }) => acc + (it.quantity || 1),
        0
      );
      onCartUpdated?.(totalCount);

      if (redirectAfter) {
        router.push('/client/carrinho');
      } else {
        setIsAddedAnimation(true);
        onShowToast(`"${product.title}" (${quantity}x) adicionado ao carrinho!`);
        setTimeout(() => setIsAddedAnimation(false), 2000);
      }
    } catch {
      onShowToast('Erro ao atualizar carrinho.');
    }
  };

  return (
    <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
      {/* Seletor de Quantidade e Botão de Favoritar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Qtd:
          </span>
          <div className="flex items-center bg-[#f2f4f5] dark:bg-zinc-800 rounded-xl p-1 border border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-700 disabled:opacity-30 transition-all cursor-pointer"
              aria-label="Diminuir quantidade"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center text-xs font-black text-[#191919] dark:text-white">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-700 transition-all cursor-pointer"
              aria-label="Aumentar quantidade"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Botão de Favoritar */}
        <button
          type="button"
          onClick={onToggleFavorite}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
            isFavorite
              ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-600'
              : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
          }`}
        >
          <Heart
            className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`}
          />
          <span>{isFavorite ? 'Favorito' : 'Favoritar'}</span>
        </button>
      </div>

      {/* Botões Principais de Compra */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Adicionar ao Carrinho */}
        <button
          type="button"
          onClick={() => handleAddToCart(false)}
          className={`w-full py-3.5 px-6 rounded-xl border-2 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
            isAddedAnimation
              ? 'bg-emerald-500 border-emerald-500 text-white'
              : 'border-[#00a2ff] text-[#00a2ff] hover:bg-[#00a2ff]/10'
          }`}
        >
          {isAddedAnimation ? (
            <>
              <Check className="w-4 h-4" />
              <span>Adicionado!</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              <span>Adicionar ao Carrinho</span>
            </>
          )}
        </button>

        {/* Comprar Agora */}
        <button
          type="button"
          onClick={() => handleAddToCart(true)}
          className="w-full py-3.5 px-6 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-[0.98] cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          <span>Comprar Agora</span>
        </button>
      </div>

      {/* Botão de Edição para Criador ou Admin */}
      {isCreatorOrAdmin && onEditProduct && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onEditProduct}
            className="w-full py-2.5 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4 text-zinc-500" />
            <span>Editar este Produto (Painel Criador)</span>
          </button>
        </div>
      )}
    </div>
  );
}
