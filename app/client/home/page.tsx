'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LogOut,
  User,
  ShoppingBag,
  Sparkles,
  Gamepad2,
  Shield,
  Palette,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function ClientHomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm">Carregando sessão...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col bg-mesh-pattern">
      {/* Top Navbar */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">UGC Marketplace</span>
              <span className="text-[10px] text-indigo-400 block -mt-1 font-semibold uppercase tracking-wider">
                Roblox Creators
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-sm font-semibold text-white leading-tight">
                    {user.username}
                  </span>
                  <span className="text-xs text-indigo-400 capitalize">
                    {user.role === 'creator' ? 'Criador UGC' : 'Comprador'}
                  </span>
                </div>

                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm border border-zinc-700 overflow-hidden">
                  {user.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatar_url}
                      alt={user.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{user.username.charAt(0).toUpperCase()}</span>
                  )}
                </div>

                <button
                  onClick={logout}
                  title="Sair da conta"
                  className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 hover:border-red-900/40 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="px-3.5 py-1.5 rounded-lg text-sm text-zinc-300 hover:text-white transition-colors"
                >
                  Entrar
                </Link>
                <Link
                  href="/auth/register"
                  className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-sm"
                >
                  Criar Conta
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Welcome Banner */}
        <div className="glass-card rounded-3xl p-8 mb-8 relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bem-vindo à plataforma UGC</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Olá, {user?.username || 'Visitante'}! 👋
            </h1>
            <p className="mt-2 text-zinc-400 text-sm sm:text-base leading-relaxed">
              Você está autenticado como{' '}
              <strong className="text-indigo-400 font-semibold uppercase">
                {user?.role || 'Visitante'}
              </strong>
              . Explore novos acessórios 3D exclusivos do Roblox ou gerencie suas coleções no catálogo.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/auth/login"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Explorar Catálogo UGC</span>
              </Link>

              {user?.role === 'admin' && (
                <Link
                  href="/admin/dashboard"
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-semibold transition-all flex items-center gap-2"
                >
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span>Painel Administrativo</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* User Profile Cards */}
        {user && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <User className="w-5 h-5" />
                <h2 className="text-base font-bold text-white">Dados da Conta</h2>
              </div>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-zinc-500 font-medium">Nome de Usuário</dt>
                  <dd className="font-semibold text-zinc-200">{user.username}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 font-medium">E-mail Cadastrado</dt>
                  <dd className="font-semibold text-zinc-200">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 font-medium">Status da Conta</dt>
                  <dd className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {user.status}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-3 text-violet-400 mb-4">
                <Gamepad2 className="w-5 h-5" />
                <h2 className="text-base font-bold text-white">Integração Roblox</h2>
              </div>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-zinc-500 font-medium">Roblox User ID</dt>
                  <dd className="font-semibold text-zinc-200">
                    {user.roblox_user_id || 'Não vinculado'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 font-medium">Tipo de Papel (Role)</dt>
                  <dd className="font-semibold text-violet-300 capitalize">{user.role}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 font-medium">ID Interno no Sistema</dt>
                  <dd className="font-mono text-xs text-zinc-400">#{user.user_id}</dd>
                </div>
              </dl>
            </div>

            <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 text-pink-400 mb-4">
                  <Palette className="w-5 h-5" />
                  <h2 className="text-base font-bold text-white">Criatividade & UGC</h2>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Crie modelos 3D no Blender, importe no Roblox Studio e compartilhe com compradores
                  de todo o Brasil.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-800">
                <a
                  href="http://localhost:3333/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <span>Ver documentação Swagger da API</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
