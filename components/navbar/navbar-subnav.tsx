'use client';

import React from 'react';
import { CATEGORIES_LIST } from './constants';
import type { CategoryItem } from './types';

interface NavbarSubnavProps {
  categories?: CategoryItem[];
  selectedCategory?: string;
  onSelectCategory: (categorySlug: string) => void;
}

export function NavbarSubnav({
  categories = CATEGORIES_LIST,
  selectedCategory = 'all',
  onSelectCategory,
}: NavbarSubnavProps) {
  return (
    <div className="w-full bg-slate-50 dark:bg-[#0e1017] border-b border-slate-200 dark:border-[#1c1f2a] text-slate-700 dark:text-zinc-300 px-3 sm:px-6 py-2 transition-colors">
      <div className="max-w-[1580px] mx-auto flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
          {categories.map((cat) => {
            const IconComp = cat.icon;
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className={`max-w-full px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-[#141620] hover:bg-slate-200 dark:hover:bg-[#1f2230] border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span className="min-w-0 wrap-anywhere">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
