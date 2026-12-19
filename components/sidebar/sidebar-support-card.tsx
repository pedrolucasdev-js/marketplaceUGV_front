'use client';

import React from 'react';
import { TbLifebuoy } from 'react-icons/tb';
import { openJivoChat } from '@/lib/jivo';

export function SidebarSupportCard() {
  return (
    <div className="mt-auto px-0 pt-2">
      <button
        type="button"
        onClick={() => openJivoChat()}
        className="flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
      >
        <TbLifebuoy className="size-4 text-muted-foreground" />
        <span className="flex-1">Suporte</span>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Online
        </span>
      </button>
    </div>
  );
}
