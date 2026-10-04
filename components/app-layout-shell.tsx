'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';

export function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Em rotas de autenticação (login, registro), não exibe a sidebar para não quebrar a tela
  const isAuthRoute = pathname.startsWith('/auth');

  if (isAuthRoute) {
    return <main className="min-h-screen w-full">{children}</main>;
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-[#09090b] flex flex-col flex-1 min-w-0 min-h-screen overflow-x-hidden">
        {/* Barra superior móvel com botão de alternar sidebar */}
        <div className="md:hidden flex items-center gap-2 p-3 border-b border-white/5 bg-[#0d0d12]/80 backdrop-blur-md sticky top-0 z-40">
          <SidebarTrigger />
          <span className="text-xs font-semibold text-zinc-300">Menu</span>
        </div>
        <div className="flex-1 w-full">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
