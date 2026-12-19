'use client';

import { cartStore } from '@/lib/cart-store';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TbShoppingCart, TbBolt, TbHeart, TbPencil, TbCheck } from 'react-icons/tb';
import { Product } from '@/lib/api';
import { useAuth } from '@/context/auth-context';

interface ProductActionsProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onEditProduct?: () => void;
  onShowToast: (message: string) => void;
}

export function ProductActions({
  product,
  isFavorite,
  onToggleFavorite,
  onEditProduct,
  onShowToast,
}: ProductActionsProps) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const available = product.status === 'published';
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
      cartStore.add(product);

      if (redirectAfter) {
        router.push('/client/carrinho');
      } else {
        setIsAddedAnimation(true);
        onShowToast(`"${product.title}" adicionado ao carrinho!`);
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
        <span className="text-xs font-semibold text-muted-foreground">{available ? "Licença única" : "Indisponível"}</span>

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
          <TbHeart
            className={`w-4 h-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`}
          />
          <span>{isFavorite ? 'Favorito' : 'Favoritar'}</span>
        </button>
      </div>

      {/* Botões Principais de Compra */}
      <div hidden={!available} className={available ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : undefined}>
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
              <TbCheck className="w-4 h-4" />
              <span>Adicionado!</span>
            </>
          ) : (
            <>
              <TbShoppingCart className="w-4 h-4" />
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
          <TbBolt className="w-4 h-4" />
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
            <TbPencil className="w-4 h-4 text-zinc-500" />
            <span>Editar este Produto (Painel Criador)</span>
          </button>
        </div>
      )}
    </div>
  );
}
