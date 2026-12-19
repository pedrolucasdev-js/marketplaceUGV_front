import type { ComponentType } from 'react';

export interface SidebarNavItem {
  title: string;
  url: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string;
}

export interface SidebarNavSection {
  label: string;
  items: SidebarNavItem[];
}
