'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useChatInbox } from '@/components/seller/chat/chat-inbox';
import { cn } from '@/lib/utils';
import type { SidebarNavItem } from './types';

interface SidebarNavGroupProps {
  label: string;
  items: SidebarNavItem[];
}

export function SidebarNavGroup({ label, items }: SidebarNavGroupProps) {
  const pathname = usePathname();
  const { unread } = useChatInbox();

  return (
    <SidebarGroup className="px-0 py-1.5">
      <SidebarGroupLabel className="h-7 rounded-lg px-3 text-[11px] font-medium text-muted-foreground">
        {label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-px">
          {items.map((item) => {
            const isActive = pathname === item.url;
            const unreadCount = item.url === '/admin/conversas' ? unread.size : 0;
            return (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  isActive={isActive}
                  render={<Link href={item.url} />}
                  className={cn(
                    'relative h-8 gap-2.5 rounded-lg px-3 text-[13px] text-sidebar-foreground/80 transition-colors',
                    'hover:bg-sidebar-accent hover:text-sidebar-foreground',
                    'data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-foreground',
                    'before:absolute before:inset-y-2 before:left-1 before:w-[3px] before:rounded-full before:bg-transparent',
                    'data-active:before:bg-sidebar-primary',
                  )}
                >
                  <item.icon
                    className={cn(
                      'size-4 text-muted-foreground',
                      isActive && 'text-sidebar-primary',
                    )}
                  />
                  <span className="flex-1 truncate">{item.title}</span>
                  {unreadCount > 0 && (
                    <span
                      aria-label={`${unreadCount} conversas não lidas`}
                      className="ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-md bg-sidebar-primary px-1 text-[11px] font-medium tabular-nums text-sidebar-primary-foreground"
                    >
                      {unreadCount}
                    </span>
                  )}
                  {item.badge && (
                    <span className="ml-auto text-[11px] text-muted-foreground">{item.badge}</span>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
