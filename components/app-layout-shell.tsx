'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldAlert, ShoppingBag, ArrowLeft, Lock } from 'lucide-react';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { useAuth } from '@/context/auth-context';

export function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Apenas as páginas administrativas (/admin) possuem a barra lateral (Sidebar)
  const isAdminRoute = pathname.startsWith('/admin');

  // Para a tela da loja/cliente (/client/*), landing page (/) e telas de login/cadastro (/auth/*):
  // NÃO HÁ SIDEBAR - visual limpo, imersivo e de largura total
  if (!isAdminRoute) {
    return <main className="min-h-screen w-full">{children}</main>;
  }

  // Se estiver carregando os dados de autenticação em uma rota de admin
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-400">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // PROTEÇÃO DE ACESSO:
  // Se for comprador (buyer), NÃO tem acesso às telas de gestão do painel /admin
  // O comprador tem acesso exclusivo ao Marketplace, Perfil, Carrinho, Favoritos e Pedidos
  const isBuyer = user?.role === 'buyer';

  if (isBuyer) {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center justify-center p-6 bg-mesh-pattern text-center">
        <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-red-500/30 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 text-red-300 text-xs font-bold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Acesso Restrito</span>
            </div>
            <h2 className="text-2xl font-black text-white">Área para Criadores UGC</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Olá, <strong className="text-zinc-200">{user?.username}</strong>! Sua conta é do tipo{' '}
              <strong className="text-indigo-400 uppercase">Comprador (Buyer)</strong>.
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Compradores têm acesso ao <strong>Marketplace de Produtos</strong>, ao seu{' '}
              <strong>Perfil</strong>, <strong>Carrinho</strong>, <strong>Favoritos</strong> e{' '}
              <strong>Meus Pedidos</strong>. As telas de cadastro de produtos, estoque e categorias
              são exclusivas para <strong>Criadores UGC (creator)</strong> e Administradores.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              href="/client/home"
              className="w-full py-3 px-4 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#00a2ff]/20 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Ir para o Marketplace de Produtos</span>
            </Link>

            <Link
              href="/client/perfil"
              className="w-full py-2.5 px-4 rounded-xl border border-zinc-800 hover:bg-white/5 text-zinc-300 text-xs font-semibold transition-all flex items-center justify-center gap-2"
            >
              <span>Acessar Meu Perfil de Comprador</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Apenas no painel do criador/administrador é renderizado o menu lateral com SidebarProvider
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-[#09090b] flex flex-col flex-1 min-w-0 min-h-screen overflow-x-hidden">
        {/* Barra superior móvel com botão para alternar a sidebar no mobile */}
        <div className="md:hidden flex items-center gap-2 p-3 border-b border-white/5 bg-[#0d0d12]/80 backdrop-blur-md sticky top-0 z-40">
          <SidebarTrigger />
          <span className="text-xs font-semibold text-zinc-300">Menu Criador / Admin</span>
        </div>
        <div className="flex-1 w-full">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
