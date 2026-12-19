'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { TbCopy, TbCheck, TbTag, TbShieldCheck, TbArrowsRightLeft, TbBox, TbFileZip } from 'react-icons/tb';
import { Product, Product3DFile } from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import { CurrencySwitcher } from '@/components/currency/currency-switcher';
import { VerifiedBadge } from './product-icons';

interface ProductInfoProps {
  product: Product;
  onOpenConverter?: () => void;
}

export function ProductInfo({ product, onOpenConverter }: ProductInfoProps) {
  const { formatDual, currency } = useCurrency();
  const { primary, secondary } = formatDual(product.price);

  const [copied, setCopied] = useState(false);

  const files3D: Product3DFile[] = useMemo(() => {
    if (!product.model_3d_files) return [];
    if (Array.isArray(product.model_3d_files)) return product.model_3d_files;
    if (typeof product.model_3d_files === 'string') {
      try {
        const parsed = JSON.parse(product.model_3d_files);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }, [product.model_3d_files]);


  const creatorName =
    product.creator?.username ||
    (product.creator_id ? `Criador #${product.creator_id}` : 'Criador Autor');

  // Tags list
  const tagsList: string[] = Array.isArray(product.tags)
    ? product.tags
    : typeof product.tags === 'string'
      ? product.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

  return (
    <div className="flex flex-col gap-6 text-[#191919] dark:text-zinc-100">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[#00a2ff] text-xs font-bold uppercase tracking-wider">
            {product.asset_type || 'Acessório'}
          </span>
          <span className="text-xs text-zinc-400">
            ID #{product.item_id}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <CurrencySwitcher onOpenConverter={onOpenConverter} />
        </div>
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
          {product.title}
        </h1>

        {/* Criador */}
        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <span>Criado por</span>
          <Link
            href={`/client/vendedor/${product.creator?.user_id || product.creator_id || 'starbby'}`}
            className="inline-flex items-center gap-1.5 font-bold text-[#191919] dark:text-zinc-100 hover:text-[#00a2ff] transition-colors group cursor-pointer"
            title="Ver perfil completo e avaliações do vendedor"
          >
            <span className="group-hover:underline underline-offset-2">{creatorName}</span>
            <VerifiedBadge className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Caixa de Preço com Destaque de Conversão (Dólar / Real) */}
      <div className="p-5 rounded-2xl bg-[#f8f9fa] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className='flex justify-between items-center w-full'>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block mb-1">
            <h1>Valor:</h1>
          </span>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-4xl font-black text-[#191919] dark:text-white tracking-tight">
              {primary}
            </span>
          </div>
        </div>

      </div>

      {(product.model_3d_url || files3D.length > 0) && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/70 to-indigo-50/70 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-200/80 dark:border-blue-900/50 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            {files3D.length > 1 ? <TbFileZip className="w-5 h-5" /> : <TbBox className="w-5 h-5" />}
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-zinc-900 dark:text-zinc-100">
                {files3D.length > 1 ? `Pacote com ${files3D.length} arquivos` : 'Arquivo digital incluso'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                {files3D.length > 1 ? 'Pacote .ZIP' : (product.model_3d_format?.toUpperCase() || '3D')}
              </span>
            </div>
            <p className="text-zinc-600 dark:text-zinc-400 text-[11px] leading-relaxed">
              {files3D.length > 1
                ? `Após a compra, você poderá baixar a pasta completa compactada (.ZIP) com todos os arquivos (${files3D.map((f) => f.format?.toUpperCase()).filter(Boolean).slice(0, 4).join(', ')}) ou arquivos avulsos no painel de pedidos.`
                : `Após a compra, o arquivo (${product.model_3d_filename || 'arquivo'}) fica liberado para download imediato na sua conta.`}
            </p>
          </div>
        </div>
      )}


      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Descrição do Produto
        </h3>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-line">
          {product.description ||
            'Ativo digital e modelo 3D de alta fidelidade para uso em jogos, renders e experiências digitais. Totalmente otimizado para fácil integração.'}
        </p>
      </div>

      {/* Tags */}
      {tagsList.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
            <TbTag className="w-3.5 h-3.5" />
            <span>Tags Relacionadas</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {tagsList.map((tag, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
