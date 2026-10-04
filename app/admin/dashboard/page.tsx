'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Users,
  Package,
  LogOut,
  ExternalLink,
  CheckCircle2,
  Gamepad2,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-400">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col bg-mesh-pattern">
      {/* Top Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">Painel Administrativo</span>
              <span className="text-[10px] text-red-400 block -mt-1 font-semibold uppercase tracking-wider">
                UGC Marketplace Admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/client/home"
              className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Visão de Usuário</span>
            </Link>
            <button
              onClick={logout}
              className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 transition-colors"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="glass-card rounded-3xl p-8 mb-8 border border-red-500/20">
          <h1 className="text-3xl font-extrabold text-white">
            Central de Controle • Administrador
          </h1>
          <p className="mt-2 text-zinc-400 text-sm">
            Bem-vindo, <strong className="text-white">{user?.username || 'Admin'}</strong>. Gerencie
            contas de usuários, aprove lançamentos de produtos UGC e audite transações.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 text-indigo-400 mb-2">
              <Users className="w-5 h-5" />
              <h2 className="text-base font-bold text-white">Usuários & Papéis</h2>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              Controle de contas com papéis de Compradores (buyer) e Criadores UGC (creator).
            </p>
            <div className="text-sm text-emerald-400 flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Banco de dados conectado</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 text-violet-400 mb-2">
              <Package className="w-5 h-5" />
              <h2 className="text-base font-bold text-white">Catálogo de Produtos</h2>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              Aprovação e moderação de novos itens 3D enviados por criadores UGC.
            </p>
            <div className="text-sm text-indigo-400 font-semibold">
              <span>Endpoint: /api/products</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 text-amber-400 mb-2">
              <Gamepad2 className="w-5 h-5" />
              <h2 className="text-base font-bold text-white">API Swagger Docs</h2>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              Documentação interativa OpenAPI 3.0 dos endpoints Fastify.
            </p>
            <a
              href="http://localhost:3333/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-semibold"
            >
              <span>Abrir Swagger UI (/docs)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
