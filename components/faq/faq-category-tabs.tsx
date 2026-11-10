'use client';

import React from 'react';
import { FAQ_CATEGORIES } from './faq-data';
import { FaqCategory } from './types';

interface FaqCategoryTabsProps {
  selectedCategory: FaqCategory;
  onSelectCategory: (cat: FaqCategory) => void;
}

export function FaqCategoryTabs({
  selectedCategory,
  onSelectCategory,
}: FaqCategoryTabsProps) {
  return (
    <section className="w-full max-w-[1400px] mx-auto px-4 sm:px-8 pt-10 pb-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        {FAQ_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 border border-blue-500'
                  : 'bg-[#12141c] text-zinc-400 hover:text-white hover:bg-[#1a1d28] border border-zinc-800'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  isSelected ? 'text-white' : 'text-zinc-500'
                }`}
              />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

