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
  Layers,
  Package,
  Tags,
  Boxes,
  Heart,
  ShoppingCart,
  Receipt,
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

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export function AppSidebar() {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const buyerNav: NavItem[] = [
    {
      title: 'Marketplace UGC',
      url: '/client/home',
      icon: ShoppingBag,
    },
    {
      title: 'Favoritos',
      url: '/client/favoritos',
      icon: Heart,
    },
    {
      title: 'Meus Pedidos',
      url: '/client/pedidos',
      icon: Receipt,
    },
    {
      title: 'Carrinho de Compras',
      url: '/client/carrinho',
      icon: ShoppingCart,
    },
    {
      title: 'Meu Perfil',
      url: '/client/perfil',
      icon: User,
    },
  ];

  const creatorMainNav: NavItem[] = [
    {
      title: 'Marketplace UGC',
      url: '/client/home',
      icon: ShoppingBag,
      badge: 'Loja',
    },
    {
      title: 'Favoritos',
      url: '/client/favoritos',
      icon: Heart,
    },
    {
      title: 'Meus Pedidos',
      url: '/client/pedidos',
      icon: Receipt,
    },
  ];

  const adminNav: NavItem[] = [
    {
      title: 'Painel do Criador',
      url: '/admin/dashboard',
      icon: ShieldAlert,
      badge: 'Gestão',
    },
    {
      title: 'Cadastrar Produto',
      url: '/admin/produtos',
      icon: Package,
      badge: 'Novo',
    },
    {
      title: 'Estoque & Catálogo',
      url: '/admin/estoque',
      icon: Boxes,
      badge: 'Estoque',
    },
    {
      title: 'Categorias',
      url: '/admin/categorias',
      icon: Tags,
    },
    {
      title: 'Perfil de Criador',
      url: '/admin/perfil',
      icon: User,
    },
  ];

  return (
    <Sidebar className="border-r border-slate-200 bg-white text-slate-800">
      {/* Cabeçalho da Sidebar com Marca e Logo */}
      <SidebarHeader className="p-4 border-b border-slate-200">
        <Link href="/client/home" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
              UGC Marketplace
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">
                {isCreatorOrAdmin ? 'Painel de Gestão' : 'Área do Comprador'}
              </span>
            </div>
          </div>
        </Link>
      </SidebarHeader>

      {/* Conteúdo com Grupos de Navegação */}
      <SidebarContent className="px-2 py-4 gap-4 bg-white">
        {/* Navegação Principal */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">
            {isCreatorOrAdmin ? 'Navegação Geral' : 'Meu Espaço'}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {(isCreatorOrAdmin ? creatorMainNav : buyerNav).map((item) => {
                const isActive = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={item.url} />}
                      className={`gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 ${
                          isActive ? 'text-indigo-600' : 'text-slate-500'
                        }`}
                      />
                      <span className="text-sm flex-1">{item.title}</span>
                      {item.badge && (
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200">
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

        {/* Gestão Exclusiva para Criadores e Administradores */}
        {isCreatorOrAdmin && (
          <>
            <SidebarSeparator className="bg-slate-200 mx-2" />
            <SidebarGroup>
              <SidebarGroupLabel className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">
                Gestão UGC & Estoque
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
                              ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                          }`}
                        >
                          <item.icon
                            className={`w-4 h-4 ${
                              isActive ? 'text-indigo-600' : 'text-slate-500'
                            }`}
                          />
                          <span className="text-sm flex-1">{item.title}</span>
                          {item.badge && (
                            <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200">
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
          </>
        )}
      </SidebarContent>

      {/* Rodapé com Informações do Usuário / Login */}
      <SidebarFooter className="p-3 border-t border-slate-200 mt-auto bg-white">
        {isAuthenticated && user ? (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs">
                {user.username?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-800 truncate">
                  {user.username}
                </span>
                <span className="text-[10px] text-slate-500 truncate capitalize font-medium">
                  {user.role === 'creator'
                    ? 'Criador UGC'
                    : user.role === 'admin'
                    ? 'Administrador'
                    : 'Comprador'}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              title="Encerrar sessão"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Link
              href="/auth/login"
              className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-all shadow-sm"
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