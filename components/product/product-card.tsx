'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TbHeart, TbBox, TbPhoto as ImageIcon } from 'react-icons/tb';
import { Product, resolveFileUrl } from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import { useTheme } from '@/context/theme-context';
import { VerifiedBadge, ProductPlaceholder } from './product-icons';
import { modelAttachments } from '@/lib/product-model-loader';
import { ProductCard3DViewer } from './product-card-3d-viewer';

interface ProductCardProps {
  product: Product;
  currentUserId?: number | null;
  currentUsername?: string | null;
  onAddToCart?: (product: Product, e: React.MouseEvent) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: number, e: React.MouseEvent) => void;
  variant?: 'dark' | 'light';
  instantDelivery?: boolean;
}

export function ProductCard({
  product,
  currentUserId,
  currentUsername,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
  variant,
  instantDelivery = true,
}: ProductCardProps) {
  const router = useRouter();
  const { formatDual } = useCurrency();
  const { isDark: themeDark } = useTheme();
  const isDark = variant !== undefined ? variant === 'dark' : themeDark;
  const { primary, secondary } = formatDual(product.price);

  const [is3DActive, setIs3DActive] = useState(false);

  const thumbUrl = resolveFileUrl(
    product.image_front_url ||
    product.thumbnail_url ||
    (Array.isArray(product.preview_images) ? product.preview_images[0] : null)
  );

  const creatorName =
    product.creator?.username ||
    (currentUserId && product.creator_id === currentUserId
      ? currentUsername
      : product.creator_id
        ? `Criador #${product.creator_id}`
        : 'starbby');

  const files = useMemo(() => modelAttachments(product.model_3d_files), [product.model_3d_files]);
  const has3D = Boolean(product.model_3d_url) && (Number(product.price) === 0 || (currentUserId != null && currentUserId === product.creator_id));
  const modelFormat = (
    product.model_3d_format ||
    product.model_3d_filename?.split('.').pop() ||
    product.model_3d_url?.split('.').pop() ||
    ''
  ).toLowerCase().trim();

  const isRenderable3D = ['glb', 'gltf', 'obj', 'fbx', 'zip'].includes(modelFormat);
  const cover = thumbUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={thumbUrl}
      alt={product.title}
      loading="lazy"
      className="h-full w-full object-contain p-2 transition-transform duration-300 ease-out group-hover:scale-105"
    />
  ) : <ProductPlaceholder />;

  return (
    <article
      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl text-left transition-all duration-200 hover:-translate-y-1 relative ${isDark
          ? 'bg-[#12141c] border border-zinc-800/80 hover:border-zinc-700/90 shadow-md hover:shadow-xl hover:shadow-black/50 p-2 sm:p-2.5'
          : 'bg-white border border-zinc-200/80 hover:border-zinc-300 hover:shadow-lg p-2.5'
        }`}
    >
      <Link
        href={`/client/produtos/${product.item_id}`}
        aria-label={`Ver ${product.title}`}
        className="absolute inset-0 z-[1] rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-indigo-500"
      />
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-xl flex items-center justify-center ${isDark ? 'bg-[#0c0e14]' : 'bg-zinc-50'
          }`}
      >
        {is3DActive && has3D && isRenderable3D && product.model_3d_url ? (
          <ProductCard3DViewer
            key={`interactive-${product.item_id}-${product.model_3d_url}`}
            modelUrl={product.model_3d_url}
            files={files}
            productId={product.item_id}
            format={modelFormat}
            fallback={cover}
          />
        ) : !thumbUrl && has3D && isRenderable3D && modelFormat !== 'zip' && product.model_3d_url ? (
          <ProductCard3DViewer
            key={`static-${product.item_id}-${product.model_3d_url}`}
            modelUrl={product.model_3d_url}
            files={files}
            productId={product.item_id}
            format={modelFormat}
            fallback={cover}
            staticMode
          />
        ) : cover}

        {/* Botão / Badge 3D Interativo */}
        {has3D && isRenderable3D && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIs3DActive((prev) => !prev);
            }}
            className={`absolute left-2 top-2 z-20 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold shadow-sm backdrop-blur-sm transition-all duration-200 cursor-pointer ${is3DActive
                ? 'bg-[#00a2ff] text-white border border-blue-400 shadow-blue-500/25'
                : 'border border-white/20 bg-black/60 hover:bg-black/85 text-white'
              }`}
            title={is3DActive ? 'Voltar para visualização estática' : 'Ver modelo 3D interativo'}
            aria-label={is3DActive ? 'Voltar para visualização estática' : 'Abrir visualização 3D'}
          >
            {is3DActive ? (
              <>
                <ImageIcon className="h-3 w-3 text-white" />
                <span>2D</span>
              </>
            ) : (
              <>
                <TbBox className="h-3 w-3 text-blue-400" />
                <span>3D</span>
              </>
            )}
          </button>
        )}

        {/* Badge para modelos 3D que não renderizam nativamente na Web */}
        {has3D && !isRenderable3D && (
          <div
            className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-md border border-amber-500/40 bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 shadow-sm backdrop-blur-sm"
            title={`Arquivo (.${modelFormat.toUpperCase() || '3D'}) disponível para download`}
          >
            <TbBox className="h-3 w-3 text-amber-400" />
            <span>{modelFormat.toUpperCase() || '3D'}</span>
          </div>
        )}

        {/* Botão Favoritos */}
        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(product.item_id, e);
            }}
            className={`absolute right-2 top-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all duration-200 ${isFavorite
                ? 'border-rose-500/50 bg-rose-500/20 text-rose-400'
                : isDark
                  ? 'border-white/10 bg-black/40 text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-rose-400'
                  : 'border-zinc-200/70 bg-white/95 text-zinc-500 opacity-0 group-hover:opacity-100 hover:text-rose-500'
              }`}
            title={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            aria-label="Favoritar"
          >
            <TbHeart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}

        {/* Botão Branco Central "Adicionar" no Hover (apenas quando não estiver no modo 3D interativo) */}
        {!is3DActive && onAddToCart && product.status === 'published' && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onAddToCart(product, e);
            }}
            className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-lg bg-white hover:bg-zinc-100 text-zinc-950 font-bold text-xs shadow-lg opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-200 z-10 whitespace-nowrap cursor-pointer active:scale-95"
            title="Adicionar ao carrinho"
          >
            Adicionar
          </button>
        )}
      </div>

      {/* Informações do Produto */}
      <div className="flex min-w-0 flex-1 flex-col pt-2.5 px-0.5">
        {/* Título */}
        <h3
          className={`line-clamp-2 text-xs sm:text-[13px] font-bold leading-tight transition-colors ${isDark ? 'text-white group-hover:text-blue-400' : 'text-zinc-900 group-hover:text-blue-600'
            }`}
          title={product.title}
        >
          {product.title}
        </h3>

        {/* Preço e Criador */}
        <div className="mt-auto pt-2 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            {/* Preço */}
            <div className="flex flex-col">
              <span
                className={`font-extrabold text-sm sm:text-base tracking-tight ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {primary}
              </span>
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-normal">
                {secondary}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const sellerId = product.creator?.user_id || product.creator_id || 'starbby';
                router.push(`/client/vendedor/${sellerId}`);
              }}
              className="flex items-center gap-1 min-w-0 text-[11px] text-zinc-400 hover:text-indigo-400 dark:hover:text-indigo-400 transition-colors z-20 cursor-pointer text-left"
              title={`Ver perfil e todas as avaliações de @${creatorName}`}
            >
              <span className="truncate hover:underline">De: {creatorName}</span>
              <VerifiedBadge className="w-3 h-3 shrink-0" />
            </button>
          </div>

          {product.status !== 'published' ? (
            <span className="text-xs font-semibold text-muted-foreground">Indisponível</span>
          ) : instantDelivery && (
            <div>
              <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
                Entrega imediata
              </span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
