'use client';

import React from 'react';
import Link from 'next/link';

interface NavbarBrandProps {
  homeHref?: string;
}

export function NavbarBrand({ homeHref = '/client/home' }: NavbarBrandProps) {
  return (
    <div className="flex items-center gap-3 shrink-0">
      <Link href={homeHref} className="flex items-center gap-2.5 group">
        <div className="flex flex-col">
          <span className="font-black text-base sm:text-lg tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-blue-400 transition-colors leading-none">
            Blox Tradder
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold tracking-wider uppercase mt-0.5">
            Mercado UGC Oficial
          </span>
        </div>
      </Link>
    </div>
  );
}
