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
  TrendingUp,
  BarChart3,
  UserCheck,
  HelpCircle,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { openJivoChat } from '@/lib/jivo';


export default function Home() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-indigo-50/30 text-slate-900 flex flex-col relative overflow-hidden">

      <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-indigo-200/35 blur-[140px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-violet-200/35 blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-base">Digital Items Marketplace</span>
              <span className="text-[10px] text-indigo-600 block -mt-1 font-semibold uppercase tracking-wider">
                Mercado de Itens & Modelos 3D
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/faq"
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
              <span>Ajuda & FAQ</span>
            </Link>

            {isAuthenticated && user ? (
              <Link
                href={user.role === 'admin' || user.role === 'creator' ? '/admin/dashboard' : '/client/home'}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
              >
                <span>Acessar Painel ({user.username})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
                >
                  Entrar
                </Link>
                <Link
                  href="/auth/register"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
                >
                  <span>Cadastrar</span>
                  <Sparkles className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-center items-center text-center px-4 sm:px-6 lg:px-8 py-20 z-10">
        <div className="max-w-4xl mx-auto space-y-8">

          <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-[1.15]">
            Compre, Venda e Crie Itens{' '}
            <span className="text-gradient-to-r from-indigo-600 bg-clip-text">
              Digitais e Modelos 3D
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Plataforma completa para criadores gerenciarem suas vendas, catálogo 3D, métricas com gráficos em tempo real e receberem via PIX com total segurança.
          </p>


          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/auth/register"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2.5 transition-all active:scale-95"
            >
           
              <span>Crie uma conta</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/client/produtos_view"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              <ShoppingBag className="w-4 h-4 text-slate-600" />
              <span>Explorar Mercado UGC</span>
            </Link>
          </div>


          {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-16 text-left">
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/80 hover:shadow-lg hover:border-indigo-200 transition-all">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mb-4">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900 mb-1">Painel & Gráficos do Vendedor</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Métricas completas de faturamento, gráficos de vendas ao longo do tempo e ranking dos produtos mais vendidos.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/80 hover:shadow-lg hover:border-violet-200 transition-all">
              <div className="w-11 h-11 rounded-xl bg-violet-50 border border-violet-100 text-violet-600 flex items-center justify-center mb-4">
                <UserCheck className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900 mb-1">Perfil Profissional</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Banner customizado, chave PIX para repasse rápido, link para seu site ou redes sociais e biografia.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/80 hover:shadow-lg hover:border-pink-200 transition-all">
              <div className="w-11 h-11 rounded-xl bg-pink-50 border border-pink-100 text-pink-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900 mb-1">API Fastify Segura</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Backend robusto com Prisma ORM, migrations no SQL Server e precificação com suporte a BRL e USD.
              </p>
            </div>
          </div> */}


        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/70 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p>© 2026 UGC Marketplace. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4">
            <Link href="/client/produtos_view" className="hover:text-indigo-600 transition-colors">
              Explorar Catálogo
            </Link>
            <Link href="/faq" className="hover:text-indigo-600 transition-colors font-medium">
              Central de Ajuda & FAQ
            </Link>
            <button
              onClick={() => openJivoChat()}
              className="hover:text-indigo-600 transition-colors flex items-center gap-1 cursor-pointer font-medium"
            >
              <MessageSquare className="w-3 h-3 text-emerald-600" />
              <span>Suporte via Chat</span>
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
