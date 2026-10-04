'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Gamepad2,
  Home,
  ShoppingBag,
  Sparkles,
  ShieldAlert,
  User,
  LogOut,
  LogIn,
  ExternalLink,
  ChevronRight,
  Layers,
} from 'lucide-react';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { useAuth } from '@/context/auth-context';

export function AppSidebar() {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();

  const mainNav = [
    {
      title: 'Início',
      url: '/client/home',
      icon: Home,
    },
    {
      title: 'Marketplace UGC',
      url: '/client/home',
      icon: ShoppingBag,
    },
    {
      title: 'Loja Pública',
      url: '/',
      icon: Layers,
    },
  ];

  const adminNav = [
    {
      title: 'Painel Admin',
      url: '/admin/dashboard',
      icon: ShieldAlert,
      badge: 'Admin',
    },
    {
      title: 'Meu Perfil',
      url: '/admin/perfil',
      icon: User,
    },
  ];

  return (
    <Sidebar className="border-r border-white/5 bg-[#0d0d12]/95 backdrop-blur-xl">
      {/* Cabeçalho da Sidebar com Marca e Logo */}
      <SidebarHeader className="p-4 border-b border-white/5">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-200">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm tracking-tight text-white group-hover:text-indigo-300 transition-colors">
              UGC Marketplace
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                Roblox Creators
              </span>
            </div>
          </div>
        </Link>
      </SidebarHeader>

      {/* Conteúdo com Grupos de Navegação */}
      <SidebarContent className="px-2 py-4 gap-4">
        {/* Navegação Principal */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-3 mb-1">
            Navegação
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {mainNav.map((item) => {
                const isActive = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={item.url} />}
                      className={`gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                        isActive
                          ? 'bg-indigo-600/15 text-indigo-300 font-medium border border-indigo-500/30'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 ${
                          isActive ? 'text-indigo-400' : 'text-zinc-400'
                        }`}
                      />
                      <span className="text-sm">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="bg-white/5 mx-2" />

        {/* Gestão e Perfil */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider px-3 mb-1">
            Gestão
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {adminNav.map((item) => {
                const isActive = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={item.url} />}
                      className={`gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                        isActive
                          ? 'bg-indigo-600/15 text-indigo-300 font-medium border border-indigo-500/30'
                          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 ${
                          isActive ? 'text-indigo-400' : 'text-zinc-400'
                        }`}
                      />
                      <span className="text-sm flex-1">{item.title}</span>
                      {item.badge && (
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {item.badge}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Rodapé com Informações do Usuário / Login */}
      <SidebarFooter className="p-3 border-t border-white/5 mt-auto">
        {isAuthenticated && user ? (
          <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm">
                {user.username?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-zinc-200 truncate">
                  {user.username}
                </span>
                <span className="text-[10px] text-zinc-500 truncate capitalize">
                  {user.role === 'creator' ? 'Criador' : 'Membro'}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Encerrar sessão"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Link
              href="/auth/login"
              className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-md shadow-indigo-600/20"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar</span>
            </Link>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}