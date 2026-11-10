'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import { AssetType, ProductStatus, Category } from '@/lib/api';
import { ASSET_TYPE_OPTIONS, STATUS_OPTIONS } from './constants';

interface ProdutoDadosPrincipaisProps {
  title: string;
  setTitle: (val: string) => void;
  description: string;
  setDescription: (val: string) => void;
  price: string;
  setPrice: (val: string) => void;
  categoryId: number | null;
  setCategoryId: (val: number | null) => void;
  categories: Category[];
  assetType: AssetType;
  setAssetType: (val: AssetType) => void;
  status: ProductStatus;
  setStatus: (val: ProductStatus) => void;
  robloxAssetId: string;
  setRobloxAssetId: (val: string) => void;
  tags: string;
  setTags: (val: string) => void;
}

export function ProdutoDadosPrincipais({
  title,
  setTitle,
  description,
  setDescription,
  price,
  setPrice,
  categoryId,
  setCategoryId,
  categories,
  assetType,
  setAssetType,
  status,
  setStatus,
  robloxAssetId,
  setRobloxAssetId,
  tags,
  setTags,
}: ProdutoDadosPrincipaisProps) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-sm font-bold text-slate-900">
        <Layers className="w-4 h-4 text-indigo-600" />
        <span>Dados Principais do Produto</span>
      </div>

      {/* Título */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
          Título do Produto *
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Valkyrie Helm Dark Edition"
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
        />
      </div>

      {/* Descrição */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
          Descrição Detalhada
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descreva detalhes, vértices, materiais, rigging e compatibilidade do modelo 3D..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all resize-y"
        />
      </div>

      {/* Grid: Preço, Categoria e Tipo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        {/* Preço em Reais (R$) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Preço em Reais (R$) *
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600 text-xs font-bold">
              R$
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="100.00"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-mono"
            />
          </div>
        </div>

        {/* Categoria */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Categoria
          </label>
          <select
            value={categoryId ?? ''}
            onChange={(e) => {
              const id = e.target.value ? Number(e.target.value) : null;
              setCategoryId(id);
              const found = categories.find((c) => c.category_id === id);
              if (found) setAssetType(found.asset_type as AssetType);
            }}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
          >
            <option value="">Selecione uma categoria</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.name} ({c.asset_type})
              </option>
            ))}
          </select>
        </div>

        {/* Tipo de Asset */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Tipo de Item
          </label>
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as AssetType)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
          >
            {ASSET_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Status de Publicação
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ProductStatus)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Código / ID Externo <span className="text-slate-400 lowercase font-normal">(opcional)</span>
          </label>
          <input
            type="text"
            value={robloxAssetId}
            onChange={(e) => setRobloxAssetId(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Ex: 1029384756"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-mono"
          />
        </div>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
          Tags <span className="text-slate-400 lowercase font-normal">(separadas por vírgula)</span>
        </label>
        <input
          type="text"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="anime, sword, dark, wings, neon, hat"
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
        />
      </div>
    </div>
  );
}

