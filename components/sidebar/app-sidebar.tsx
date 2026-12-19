'use client';

import * as React from 'react';
import { Sidebar, SidebarContent } from '@/components/ui/sidebar';
import { useAuth } from '@/context/auth-context';
import { SidebarHeader } from './sidebar-header';
import { SidebarNavGroup } from './sidebar-nav-group';
import { SidebarSupportCard } from './sidebar-support-card';
import { SidebarHideValues } from './sidebar-hide-values';
import { SidebarUserFooter } from './sidebar-user-footer';
import { buyerNavItems, getCreatorNavSections } from './sidebar-nav-config';
import type { SidebarNavSection } from './types';

export function AppSidebar() {
  const { user } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';
  const isMasterUser = Boolean(user?.masterrole || user?.role === 'admin');

  const sections: SidebarNavSection[] = isCreatorOrAdmin
    ? getCreatorNavSections(isMasterUser)
    : [{ label: 'Meu Espaço', items: buyerNavItems }];

  return (
    <Sidebar className="border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader />
      <SidebarContent className="gap-0 bg-sidebar px-2 py-2">
        {sections.map((section) => (
          <SidebarNavGroup key={section.label} label={section.label} items={section.items} />
        ))}
        <div className="mt-auto">
          {isCreatorOrAdmin && <SidebarHideValues />}
          <SidebarSupportCard />
        </div>
      </SidebarContent>
      <SidebarUserFooter isCreatorOrAdmin={isCreatorOrAdmin} />
    </Sidebar>
  );
}
