'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { SidebarHeader as HeaderBase } from '@/components/ui/sidebar';

interface SidebarHeaderProps {
  isCreatorOrAdmin?: boolean;
}

export function SidebarHeader({ isCreatorOrAdmin = false }: SidebarHeaderProps) {
  return (
    <HeaderBase className="p-4 border-b border-slate-200">
      <Link href="/client/home" className="flex items-center gap-3 group">
        <div className="flex flex-col">
          <span className="font-bold text-sm tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
            Gestão Comercial
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">
              {isCreatorOrAdmin ? 'Painel de Gestão' : 'Área do Comprador'}
            </span>
          </div>
        </div>
      </Link>
    </HeaderBase>
  );
}
