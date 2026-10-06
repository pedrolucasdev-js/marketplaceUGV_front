'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Shield,
  Calendar,
  Gamepad2,
  Heart,
  Receipt,
  ShoppingCart,
  ArrowLeft,
  LogOut,
  Boxes,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function ClientPerfilPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [ordersCount, setOrdersCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    try {
      const orders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
      setOrdersCount(Array.isArray(orders) ? orders.length : 0);

      const favs = JSON.parse(localStorage.getItem('ugc_favorites_ids') || '[]');
      setFavoritesCount(Array.isArray(favs) ? favs.length : 0);

      const cart = JSON.parse(localStorage.getItem('ugc_user_cart') || '[]');
      setCartCount(Array.isArray(cart) ? cart.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0) : 0);
    } catch {}
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20">
      {/* Header Estilo Mercado Roblox */}
      <header className="w-full bg-white border-b border-zinc-200 sticky top-0 z-40 px-4 sm:px-8 py-3">
        <div className="max-w-[1500px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/client/home"
              className="text-2xl sm:text-3xl font-extrabold text-[#191919] tracking-tight hover:opacity-80 transition-opacity"
            >
              Mercado
            </Link>
            <span className="text-zinc-300 font-light hidden sm:inline">|</span>
            <div className="flex items-center gap-2 text-zinc-800 font-bold text-sm sm:text-base">
              <User className="w-4 h-4 text-indigo-600" />
              <span>Meu Perfil</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xl">
            <Link
              href="/client/favoritos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meus Favoritos"
            >
              <Heart className="w-5 h-5" />
            </Link>

            <Link
              href="/client/pedidos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meus Pedidos"
            >
              <Receipt className="w-5 h-5" />
            </Link>

            <Link
              href="/client/carrinho"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meu Carrinho"
            >
              <ShoppingCart className="w-5 h-5" />
            </Link>

            {isCreatorOrAdmin && (
              <Link
                href="/admin/dashboard"
                className="hidden md:flex h-9 px-3 rounded-lg border border-zinc-300 hover:border-zinc-400 bg-white text-zinc-800 text-xs font-bold items-center gap-1.5 transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                <span>Painel Criador</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="max-w-[1000px] w-full mx-auto px-4 sm:px-8 py-8 flex-1 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
          <Link
            href="/client/home"
            className="text-xs text-zinc-500 hover:text-zinc-800 flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Catálogo do Mercado</span>
          </Link>

          <button
            onClick={logout}
            className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Encerrar Sessão</span>
          </button>
        </div>

        {/* Card de Identificação do Usuário */}
        <div className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-3xl font-extrabold shadow-md shrink-0">
              {user?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatar_url}
                  alt={user.username}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl font-black text-[#191919]">{user?.username || 'Usuário'}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    user?.role === 'creator'
                      ? 'bg-purple-100 text-purple-700'
                      : user?.role === 'admin'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {user?.role === 'creator'
                    ? 'Criador UGC'
                    : user?.role === 'admin'
                    ? 'Administrador'
                    : 'Comprador (Buyer)'}
                </span>
              </div>
              <p className="text-xs text-zinc-500 flex items-center justify-center sm:justify-start gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{user?.email || 'email@exemplo.com'}</span>
              </p>
              {user?.roblox_user_id && (
                <p className="text-xs text-zinc-500 flex items-center justify-center sm:justify-start gap-1.5 font-mono">
                  <Gamepad2 className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Roblox ID: {user.roblox_user_id}</span>
                </p>
              )}
            </div>
          </div>

          {/* Cards de Métricas da Conta */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-zinc-200">
            <Link
              href="/client/pedidos"
              className="p-4 rounded-2xl bg-white border border-zinc-200/80 hover:border-zinc-300 transition-colors space-y-1 block"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Meus Pedidos</span>
                <Receipt className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-black text-[#191919]">{ordersCount}</div>
              <span className="text-[11px] text-zinc-400">Compras registradas</span>
            </Link>

            <Link
              href="/client/favoritos"
              className="p-4 rounded-2xl bg-white border border-zinc-200/80 hover:border-zinc-300 transition-colors space-y-1 block"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Itens Favoritos</span>
                <Heart className="w-4 h-4 text-red-500" />
              </div>
              <div className="text-2xl font-black text-[#191919]">{favoritesCount}</div>
              <span className="text-[11px] text-zinc-400">Salvos para depois</span>
            </Link>

            <Link
              href="/client/carrinho"
              className="p-4 rounded-2xl bg-white border border-zinc-200/80 hover:border-zinc-300 transition-colors space-y-1 block"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">No Carrinho</span>
                <ShoppingCart className="w-4 h-4 text-[#00a2ff]" />
              </div>
              <div className="text-2xl font-black text-[#191919]">{cartCount}</div>
              <span className="text-[11px] text-zinc-400">Prontos para checkout</span>
            </Link>
          </div>
        </div>

        {/* Informações de Permissões */}
        <div className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#191919] flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" />
            <span>Permissões e Nível de Acesso da Sua Conta</span>
          </h2>

          {user?.role === 'buyer' ? (
            <div className="space-y-2 text-xs text-zinc-600 leading-relaxed">
              <p>
                Sua conta possui permissão de <strong>Comprador (buyer)</strong>. Você tem acesso livre
                a todas as áreas do cliente:
              </p>
              <ul className="list-disc list-inside space-y-1 text-zinc-700 pl-1 font-medium">
                <li>Catálogo oficial de produtos e Mercado Roblox</li>
                <li>Carrinho de compras interativo</li>
                <li>Lista de itens favoritos</li>
                <li>Histórico detalhado de pedidos realizados</li>
                <li>Perfil pessoal com dados cadastrais</li>
              </ul>
              <p className="text-[11px] text-zinc-400 pt-1">
                * As áreas administrativas e de controle de estoque são restritas para Criadores UGC (creator) e Administradores (admin).
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-zinc-600 leading-relaxed">
              <p>
                Sua conta possui permissão de <strong>Criador UGC (creator)</strong>. Você tem acesso total
                para gerenciar o catálogo, publicar novos modelos e controlar estoques:
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/admin/dashboard"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Painel do Criador (Dashboard)</span>
                </Link>

                <Link
                  href="/admin/estoque"
                  className="px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-zinc-800 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Boxes className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tela de Estoque & Catálogo</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
