'use client';

import React from 'react';
import Link from 'next/link';
import { User, ArrowLeft, Mail, Shield, Calendar } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function AdminProfilePage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col bg-mesh-pattern p-6">
      <div className="max-w-4xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-lg">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Perfil do Usuário</h1>
              <p className="text-xs text-zinc-400">Gerencie suas informações de conta</p>
            </div>
          </div>
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Painel</span>
          </Link>
        </div>

        <div className="glass-card rounded-2xl p-6 border border-zinc-800 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-xl font-bold">
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">{user?.username || 'Usuário'}</h2>
              <p className="text-sm text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5 text-zinc-500" />
                {user?.email || 'email@exemplo.com'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-800">
            <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
              <span className="text-xs text-zinc-400 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                Função
              </span>
              <p className="text-sm font-semibold text-white mt-1 capitalize">
                {user?.role || 'Membro'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
              <span className="text-xs text-zinc-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                Status
              </span>
              <p className="text-sm font-semibold text-emerald-400 mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Conta Ativa
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}