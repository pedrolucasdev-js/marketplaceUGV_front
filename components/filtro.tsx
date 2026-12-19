'use client';

import React, { useRef } from 'react';
import { TbChevronDown, TbChevronLeft, TbChevronRight, TbCheck, TbX, TbFilter } from 'react-icons/tb';
import { AssetType } from '@/lib/api';

export interface MarketFilterState {
  category: AssetType | 'all';
  creatorFilter: 'all' | 'mine';
  priceRange: 'any' | 'free' | 'under_25' | '25_100' | 'above_100';
  sortBy: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
  saleType: 'all' | 'buy_now';
  availability: 'all' | 'available_only';
  selectedTag: string | null;
}

export type RobloxFilterState = MarketFilterState;

interface FiltroProps {
  filters: MarketFilterState;
  onChange: (filters: MarketFilterState) => void;
  isCreator: boolean;
  totalItems: number;
}

// Lista de tags estilo carrossel do Mercado
export const MARKET_TAGS = [
  { id: 'todos', label: 'Todos', category: 'all' },
  { id: 'hat', label: 'Chapéus', category: 'hat' as AssetType },
  { id: 'shirt', label: 'Camisas', category: 'shirt' as AssetType },
  { id: 'pants', label: 'Calças', category: 'pants' as AssetType },
  { id: 'accessory', label: 'Acessórios', category: 'accessory' as AssetType },
  { id: 'gear', label: 'Equipamentos', category: 'gear' as AssetType },
  { id: 'ninja', label: 'ninja' },
  { id: 'martial arts', label: 'martial arts' },
  { id: 'weapon', label: 'weapon' },
  { id: 'ranged', label: 'ranged' },
  { id: 'metal', label: 'metal' },
  { id: 'steven', label: 'steven' },
  { id: 'emotes', label: 'emotes' },
  { id: 'cheeks', label: 'cheeks' },
  { id: 'scarf', label: 'scarf' },
  { id: 'nails', label: 'nails' },
  { id: 'beard', label: 'beard' },
  { id: 'fang', label: 'fang' },
  { id: 'ushanka', label: 'ushanka' },
  { id: 'fedora', label: 'fedora' },
  { id: 'scene', label: 'scene' },
  { id: 'necklace', label: 'necklace' },
  { id: 'slippers', label: 'slippers' },
  { id: 'mouthless', label: 'mouthless' },
  { id: 'eyepatch', label: 'eyepatch' },
];

export const ROBLOX_TAGS = MARKET_TAGS;

export function Filtro({
  filters,
  onChange,
  isCreator,
  totalItems,
}: FiltroProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -220, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 220, behavior: 'smooth' });
    }
  };

  const handleTagClick = (tag: (typeof MARKET_TAGS)[0]) => {
    if (tag.category) {
      onChange({
        ...filters,
        category: tag.category as AssetType | 'all',
        selectedTag: tag.id === 'todos' ? null : tag.id,
      });
    } else {
      onChange({
        ...filters,
        selectedTag: filters.selectedTag === tag.id ? null : tag.id,
      });
    }
  };

  return (
    <div className="w-full space-y-3 pt-2 pb-4">
      {/* 1. Linha Superior de Dropdowns */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#393b3d]">
        {/* Dropdown de Categorias */}
        <div className="relative">
          <select
            value={filters.category}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value as AssetType | 'all',
              })
            }
            className="h-8 pl-3 pr-7 bg-[#f2f4f5] hover:bg-[#e3e5e7] border border-transparent rounded-lg font-medium text-xs text-[#191919] appearance-none cursor-pointer transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-400"
          >
            <option value="all">All</option>
            <option value="hat">Chapéus & Capuzes</option>
            <option value="shirt">Camisas</option>
            <option value="pants">Calças</option>
            <option value="accessory">Acessórios</option>
            <option value="gear">Equipamentos</option>
            <option value="other">Outros</option>
          </select>
          <TbChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Dropdown de Criadores */}
        <div className="relative">
          <select
            value={filters.creatorFilter}
            onChange={(e) =>
              onChange({
                ...filters,
                creatorFilter: e.target.value as 'all' | 'mine',
              })
            }
            className="h-8 pl-3 pr-7 bg-[#f2f4f5] hover:bg-[#e3e5e7] border border-transparent rounded-lg font-medium text-xs text-[#191919] appearance-none cursor-pointer transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-400"
          >
            <option value="all">All Creators</option>
            {isCreator && <option value="mine">Meus Produtos (Criador)</option>}
          </select>
          <TbChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Dropdown de Preço */}
        <div className="relative">
          <select
            value={filters.priceRange}
            onChange={(e) =>
              onChange({
                ...filters,
                priceRange: e.target.value as MarketFilterState['priceRange'],
              })
            }
            className="h-8 pl-3 pr-7 bg-[#f2f4f5] hover:bg-[#e3e5e7] border border-transparent rounded-lg font-medium text-xs text-[#191919] appearance-none cursor-pointer transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-400"
          >
            <option value="any">Any Price</option>
            <option value="free">Grátis</option>
            <option value="under_25">Até 25</option>
            <option value="25_100">25 a 100</option>
            <option value="above_100">Acima de 100</option>
          </select>
          <TbChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Dropdown Ordenar por */}
        <div className="relative">
          <select
            value={filters.sortBy}
            onChange={(e) =>
              onChange({
                ...filters,
                sortBy: e.target.value as MarketFilterState['sortBy'],
              })
            }
            className="h-8 pl-3 pr-7 bg-[#f2f4f5] hover:bg-[#e3e5e7] border border-transparent rounded-lg font-medium text-xs text-[#191919] appearance-none cursor-pointer transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-400"
          >
            <option value="relevance">Ordenar por Relevance</option>
            <option value="price_asc">Preço: Menor ao Maior</option>
            <option value="price_desc">Preço: Maior ao Menor</option>
            <option value="newest">Mais Recentes</option>
          </select>
          <TbChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Dropdown Tipo de Venda */}
        <div className="relative hidden sm:block">
          <select
            value={filters.saleType}
            onChange={(e) =>
              onChange({
                ...filters,
                saleType: e.target.value as 'all' | 'buy_now',
              })
            }
            className="h-8 pl-3 pr-7 bg-[#f2f4f5] hover:bg-[#e3e5e7] border border-transparent rounded-lg font-medium text-xs text-[#191919] appearance-none cursor-pointer transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-400"
          >
            <option value="all">Tipo de venda</option>
            <option value="buy_now">Compra Imediata</option>
          </select>
          <TbChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Dropdown Itens não disponíveis */}
        <div className="relative hidden md:block">
          <select
            value={filters.availability}
            onChange={(e) =>
              onChange({
                ...filters,
                availability: e.target.value as 'all' | 'available_only',
              })
            }
            className="h-8 pl-3 pr-7 bg-[#f2f4f5] hover:bg-[#e3e5e7] border border-transparent rounded-lg font-medium text-xs text-[#191919] appearance-none cursor-pointer transition-colors focus:outline-none focus:ring-1 focus:ring-zinc-400"
          >
            <option value="all">Itens não disponíveis</option>
            <option value="available_only">Ocultar Indisponíveis</option>
          </select>
          <TbChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Limpar Filtros Ativos */}
        {(filters.category !== 'all' ||
          filters.creatorFilter !== 'all' ||
          filters.priceRange !== 'any' ||
          filters.selectedTag) && (
            <button
              onClick={() =>
                onChange({
                  category: 'all',
                  creatorFilter: 'all',
                  priceRange: 'any',
                  sortBy: 'relevance',
                  saleType: 'all',
                  availability: 'all',
                  selectedTag: null,
                })
              }
              className="h-8 px-2.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-1 transition-colors ml-auto"
            >
              <TbX className="w-3.5 h-3.5" />
              <span>Limpar filtros</span>
            </button>
          )}
      </div>

      {/* 2. Carrossel Horizontal de Tags / Pílulas do Mercado */}
      <div className="relative flex items-center group">
        <button
          onClick={scrollLeft}
          className="hidden group-hover:flex absolute left-0 z-10 w-7 h-7 -ml-2 rounded-full bg-white shadow-md border border-zinc-200 items-center justify-center text-zinc-700 hover:bg-zinc-50 transition-all"
          title="Rolar para esquerda"
        >
          <TbChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollContainerRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1 px-0.5 w-full"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {MARKET_TAGS.map((tag) => {
            const isCategoryActive =
              tag.category && filters.category === tag.category;
            const isTagActive = filters.selectedTag === tag.id;
            const isTodos =
              tag.id === 'todos' &&
              filters.category === 'all' &&
              !filters.selectedTag;
            const isSelected = isCategoryActive || isTagActive || isTodos;

            return (
              <button
                key={tag.id}
                onClick={() => handleTagClick(tag)}
                className={`h-7 px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 shrink-0 ${isSelected
                    ? 'bg-[#191919] text-white font-semibold shadow-xs'
                    : 'bg-[#f2f4f5] hover:bg-[#e3e5e7] text-[#393b3d]'
                  }`}
              >
                <span>{tag.label}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={scrollRight}
          className="flex absolute right-0 z-10 w-7 h-7 -mr-1 rounded-full bg-white shadow-md border border-zinc-200 items-center justify-center text-zinc-700 hover:bg-zinc-50 transition-all"
          title="Rolar para direita"
        >
          <TbChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
