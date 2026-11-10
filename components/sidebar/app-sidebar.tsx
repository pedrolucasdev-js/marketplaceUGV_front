'use client';

import * as React from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { useAuth } from '@/context/auth-context';
import { SidebarHeader } from './sidebar-header';
import { SidebarNavGroup } from './sidebar-nav-group';
import { SidebarSupportCard } from './sidebar-support-card';
import { SidebarUserFooter } from './sidebar-user-footer';
import {
  buyerNavItems,
  creatorMainNavItems,
  getAdminNavItems,
} from './sidebar-nav-config';

export function AppSidebar() {
  const { user } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';
  const isMasterUser = Boolean(user?.masterrole || user?.role === 'admin');

  const mainNavItems = isCreatorOrAdmin ? creatorMainNavItems : buyerNavItems;
  const adminNavItems = isCreatorOrAdmin ? getAdminNavItems(isMasterUser) : [];

  return (
    <Sidebar className="border-r w-70 border-slate-200 bg-white text-slate-800">
      <SidebarHeader isCreatorOrAdmin={isCreatorOrAdmin} />
      <SidebarContent className="px-2 py-4 gap-4 bg-white">
        {/* Menu Principal */}
        <SidebarNavGroup
          label={isCreatorOrAdmin ? 'Navegação Geral' : 'Meu Espaço'}
          items={mainNavItems}
        />
        {/* Gestão Exclusiva para Criadores e Administradores */}
        {isCreatorOrAdmin && (
          <>
            <SidebarSeparator className="bg-slate-200 mx-2" />
            <SidebarNavGroup
              label="Gestão UGC & Estoque"
              items={adminNavItems}
            />
          </>
        )}
        {/* Card de Atendimento Rápido JivoChat */}
        <SidebarSupportCard />
      </SidebarContent>
      {/* 3. Rodapé com Informações da Conta e Sessão */}
      <SidebarUserFooter isCreatorOrAdmin={isCreatorOrAdmin} />
    </Sidebar>
  );
}
