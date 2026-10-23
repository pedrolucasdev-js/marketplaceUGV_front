'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldAlert,
  ShoppingBag,
  Lock,
  LogIn,
  UserPlus,
  ArrowRight,
  Sparkles,
  Gamepad2,
  UserCheck,
} from 'lucide-react';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { useAuth } from '@/context/auth-context';

export function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Definições de rotas protegidas e regras de autorização
  const isAdminRoute = pathname.startsWith('/admin');
  const isProtectedClientRoute =
    pathname.startsWith('/client/pedidos') ||
    pathname.startsWith('/client/perfil') ||
    pathname.startsWith('/client/carrinho') ||
    pathname.startsWith('/client/favoritos');
  const isAuthRoute = pathname.startsWith('/auth/login') || pathname.startsWith('/auth/register');

  // Redireciona usuários já autenticados que acessam páginas de login/registro
  useEffect(() => {
    if (!isLoading && isAuthenticated && user && isAuthRoute) {
      if (user.role === 'creator' || user.role === 'admin') {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/client/home');
      }
    }
  }, [isLoading, isAuthenticated, user, isAuthRoute, router]);

  // Se estiver carregando os dados de autenticação em uma rota restrita
  if (isLoading && (isAdminRoute || isProtectedClientRoute)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500 gap-3">
        <div className="w-9 h-9 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-500 tracking-wider uppercase">
          Verificando permissões de acesso...
        </span>
      </div>
    );
  }

  
  // 1. VALIDAÇÃO DE PERMISSÕES PARA TELAS ADMINISTRATIVAS (/admin/*)
  if (isAdminRoute) {
    // Caso A: Usuário NÃO autenticado (Visitante deslogado)
    if (!isAuthenticated || !user) {
      return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-6 bg-mesh-pattern text-center relative overflow-hidden">
          <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-red-200 shadow-xl space-y-6 z-10 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Autenticação Obrigatória</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900">Área para Criadores UGC</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Você tentou acessar uma área de gestão de produtos e estoque ({pathname}).
                Esta tela exige autenticação com permissão de <strong>Criador UGC</strong> ou <strong>Administrador</strong>.
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <Link
                href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Fazer Login como Criador UGC</span>
              </Link>

              <Link
                href="/client/home"
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-all flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-slate-500" />
                <span>Voltar para o Catálogo Público</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // Caso B: Usuário autenticado, mas com papel COMPRADOR (Buyer)
    if (user.role === 'buyer') {
      return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-6 bg-mesh-pattern text-center relative overflow-hidden">
          <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-amber-200 shadow-xl space-y-6 z-10 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-sm">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Acesso Negado: Perfil Comprador</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900">Sem Permissão de Criador</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Olá, <strong className="text-slate-900">{user.username}</strong>! Sua conta está identificada como{' '}
                <strong className="text-indigo-600 uppercase">Comprador (Buyer)</strong>.
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Compradores têm acesso completo ao <strong>Marketplace</strong>, ao seu{' '}
                <strong>Carrinho</strong>, <strong>Favoritos</strong> e{' '}
                <strong>Meus Pedidos</strong>. As telas de publicação de modelos 3D, controle de estoque
                e faturamento são exclusivas para <strong>Criadores UGC (creator)</strong>.
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <Link
                href="/client/home"
                className="w-full py-3 px-4 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md shadow-[#00a2ff]/20 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Ir para o Marketplace de Produtos</span>
              </Link>

              <Link
                href="/client/perfil"
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-all flex items-center justify-center gap-2"
              >
                <span>Acessar Meu Perfil de Comprador</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // Caso C: Autenticado como Criador UGC (creator) ou Administrador (admin)
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="bg-slate-50 flex flex-col flex-1 min-w-0 min-h-screen overflow-x-hidden text-slate-900">
          <div className="md:hidden flex items-center gap-2 p-3 border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-40">
            <SidebarTrigger />
            <span className="text-xs font-semibold text-slate-800">
              {user.role === 'creator' ? 'Painel Criador UGC' : 'Painel Administrativo'}
            </span>
          </div>
          <div className="flex-1 w-full">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  // =========================================================================
  // 2. VALIDAÇÃO DE PERMISSÕES PARA TELAS PRIVADAS DO CLIENTE (/client/*)
  // (/client/pedidos, /client/perfil, /client/carrinho, /client/favoritos)
  // =========================================================================
  if (isProtectedClientRoute && (!isAuthenticated || !user)) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-6 bg-mesh-pattern text-center relative overflow-hidden">
        <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-slate-200 shadow-xl space-y-6 z-10 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-wider">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Login Necessário</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900">Acesse sua Conta</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Para visualizar seus pedidos, carrinho de compras, itens favoritos ou perfil,
              você precisa estar conectado na plataforma.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Fazer Login</span>
            </Link>

            <Link
              href="/auth/register"
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-all flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4 text-slate-500" />
              <span>Criar Conta Gratuita</span>
            </Link>

            <Link
              href="/client/home"
              className="text-xs text-slate-500 hover:text-slate-800 transition-colors pt-1"
            >
              Voltar ao Catálogo do Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Demais telas públicas (Landing Page "/", Catálogo "/client/home", etc.)
  return <main className="min-h-screen w-full">{children}</main>;
}
