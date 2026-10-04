'use client';

import React from 'react';
import Link from 'next/link';
import {
  Gamepad2,
  Sparkles,
  ShoppingBag,
  Palette,
  ArrowRight,
  ShieldCheck,
  Zap,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col bg-mesh-pattern relative overflow-hidden">
      {/* Luzes de fundo decorativas */}
      <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-indigo-600/15 blur-[140px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-violet-600/15 blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">UGC Marketplace</span>
              <span className="text-[10px] text-indigo-400 block -mt-1 font-semibold uppercase tracking-wider">
                Roblox Creators
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <Link
                href="/client/home"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
              >
                <span>Meu Painel ({user.username})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                >
                  Entrar
                </Link>
                <Link
                  href="/auth/register"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/25 flex items-center gap-1.5"
                >
                  <span>Cadastrar</span>
                  <Sparkles className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col justify-center items-center text-center px-4 sm:px-6 lg:px-8 py-20 z-10">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            <span>O Próximo Nível do Universo UGC Roblox</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-[1.15]">
            Compre, Venda e Crie Itens{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
              UGC para Roblox
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-zinc-400 leading-relaxed">
            A plataforma completa e conectada com seu backend Fastify para gerenciar transações,
            modelos 3D e contas de compradores e criadores de conteúdo.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/auth/register"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-bold text-sm shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2.5 transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Criar Conta de Criador / Comprador</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/auth/login"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <span>Acessar Conta Existente</span>
            </Link>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-16 text-left">
            <div className="glass-card rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white mb-1">Catálogo Exclusivo</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Chapéus, roupas, acessórios e gear verificados com visualização em 3D.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center mb-4">
                <Palette className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white mb-1">Área para Criadores</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Envie seus modelos, precifique em BRL ou Robux e acompanhe o faturamento.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white mb-1">API Fastify & JWT</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Autenticação de alto desempenho, banco SQL Server com Prisma ORM e documentação Swagger.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/60 py-6 text-center text-xs text-zinc-500">
        © 2026 UGC Marketplace. Todos os direitos reservados.
      </footer>
    </div>
  );
}
