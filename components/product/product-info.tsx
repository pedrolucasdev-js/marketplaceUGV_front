'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Copy, Check, Sparkles, Tag, ShieldCheck, ArrowRightLeft } from 'lucide-react';
import { Product } from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import { CurrencySwitcher } from '@/components/currency/currency-switcher';
import { RobloxVerifiedBadge } from './product-icons';

interface ProductInfoProps {
  product: Product;
  onOpenConverter?: () => void;
}

export function ProductInfo({ product, onOpenConverter }: ProductInfoProps) {
  const { formatDual, currency } = useCurrency();
  const { primary, secondary } = formatDual(product.price);

  const [copied, setCopied] = useState(false);

  const handleCopyAssetId = () => {
    if (!product.roblox_asset_id) return;
    navigator.clipboard.writeText(product.roblox_asset_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const creatorName =
    product.creator?.username ||
    (product.creator_id ? `Criador #${product.creator_id}` : 'Roblox Creator');

  // Tags list
  const tagsList: string[] = Array.isArray(product.tags)
    ? product.tags
    : typeof product.tags === 'string'
    ? product.tags.split(',').map((t) => t.trim()).filter(Boolean)
    : [];

  return (
    <div className="flex flex-col gap-6 text-[#191919] dark:text-zinc-100">
      {/* Top Meta: Categoria & Status */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[#00a2ff] text-xs font-bold uppercase tracking-wider">
            {product.asset_type || 'Acessório'}
          </span>
          <span className="text-xs text-zinc-400">
            ID #{product.item_id}
          </span>
        </div>

        {/* Currency Switcher inline */}
        <div className="flex items-center gap-2">
          <CurrencySwitcher onOpenConverter={onOpenConverter} />
        </div>
      </div>

      {/* Título do Produto */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
          {product.title}
        </h1>

        {/* Criador */}
        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          <span>Criado por</span>
          <div className="inline-flex items-center gap-1.5 font-bold text-[#191919] dark:text-zinc-100 hover:text-[#00a2ff] transition-colors">
            <span>{creatorName}</span>
            <RobloxVerifiedBadge className="w-4 h-4" />
          </div>
          {product.creator?.roblox_user_id && (
            <span className="text-xs text-zinc-400 font-mono">
              (Roblox ID: {product.creator.roblox_user_id})
            </span>
          )}
        </div>
      </div>

      {/* Caixa de Preço com Destaque de Conversão (Dólar / Real) */}
      <div className="p-5 rounded-2xl bg-[#f8f9fa] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 block mb-1">
            Preço do Ativo ({currency === 'USD' ? 'Dólar Americano' : 'Real Brasileiro'})
          </span>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-4xl font-black text-[#191919] dark:text-white tracking-tight">
              {primary}
            </span>
            <span className="text-sm sm:text-base font-semibold text-zinc-500 dark:text-zinc-400">
              {secondary}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-800 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700">
          <ArrowRightLeft className="w-4 h-4 text-[#00a2ff] flex-shrink-0" />
          <span>Câmbio automático: $ 1.00 USD = R$ 5.50 BRL</span>
        </div>
      </div>

      {/* Roblox Asset ID & Autenticidade */}
      {product.roblox_asset_id && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-900/40">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-[#00a2ff]" />
            <span className="text-zinc-600 dark:text-zinc-300">Roblox Asset ID:</span>
            <code className="font-mono font-bold text-zinc-800 dark:text-zinc-100">
              {product.roblox_asset_id}
            </code>
          </div>
          <button
            type="button"
            onClick={handleCopyAssetId}
            className="flex items-center gap-1 text-xs font-bold text-[#00a2ff] hover:text-[#008fe6] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar ID</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Descrição Detalhada */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Descrição do Produto
        </h3>
        <p className="text-sm sm:text-base leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-line">
          {product.description ||
            'Item UGC de alta fidelidade desenvolvido para avatares Roblox. Totalmente compatível com Roblox Studio e experiências compatíveis.'}
        </p>
      </div>

      {/* Tags */}
      {tagsList.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" />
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
