'use client';

import React, { useEffect, useState } from 'react';
import { TbStack2, TbLayoutGrid } from 'react-icons/tb';
import { Product, getProducts } from '@/lib/api';
import { ProductCard } from './product-card';

interface ProductRelatedProps {
  currentProductId: number;
  assetType?: string;
  creatorId?: number | null;
  onAddToCart?: (product: Product, e: React.MouseEvent) => void;
  favoriteIds?: number[];
  onToggleFavorite?: (productId: number, e: React.MouseEvent) => void;
}

export function ProductRelated({
  currentProductId,
  assetType,
  creatorId,
  onAddToCart,
  favoriteIds = [],
  onToggleFavorite,
}: ProductRelatedProps) {
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadRelated() {
      try {
        setLoading(true);
        const res = await getProducts({
          asset_type: assetType,
          limit: 8,
        });

        if (isMounted) {
          const list = (res.data?.products || []).filter(
            (p) => p.item_id !== currentProductId
          );
          setRelated(list.slice(0, 4));
        }
      } catch {
        if (isMounted) setRelated([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadRelated();

    return () => {
      isMounted = false;
    };
  }, [currentProductId, assetType, creatorId]);

  if (loading) {
    return (
      <div className="py-8 space-y-4">
        <div className="h-6 w-48 bg-zinc-200 dark:bg-zinc-800 rounded-md animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="aspect-square bg-zinc-200 dark:bg-zinc-800 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (related.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6 pt-10 border-t border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TbLayoutGrid className="w-5 h-5 text-[#00a2ff]" />
          <h2 className="text-lg sm:text-xl font-bold text-[#191919] dark:text-white">
            Produtos Relacionados
          </h2>
        </div>
        <span className="text-xs text-zinc-500">
          Mais itens na categoria {assetType}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
        {related.map((prod) => (
          <ProductCard
            key={prod.item_id}
            product={prod}
            onAddToCart={onAddToCart}
            isFavorite={favoriteIds.includes(prod.item_id)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </div>
  );
}
