'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, Clock, Wallet, ArrowRight } from 'lucide-react';
import { IStripeConnectStatusData } from '@/lib/api';

interface DashboardPayoutBannerProps {
  stripeStatus: IStripeConnectStatusData;
  hasPayoutAccount: boolean;
}

export function DashboardPayoutBanner({
  stripeStatus,
  hasPayoutAccount,
}: DashboardPayoutBannerProps) {
  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-violet-50/60 to-white p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div className="space-y-1.5 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          {stripeStatus.hasAccount && (stripeStatus.status === 'active' || stripeStatus.transfersEnabled) ? (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Conta de recebimentos ativa
            </span>
          ) : stripeStatus.hasAccount && stripeStatus.status === 'restricted' ? (
            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
              <AlertCircle className="w-3 h-3 text-rose-600" />
              Conta de recebimentos restrita
            </span>
          ) : stripeStatus.hasAccount ? (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Pendente de Conclusão
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-wider">
              Não Vinculada
            </span>
          )}
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Verifique se sua conta de recebimentos sempre está ativa, para receber seus pagamentos corretamente.
        </p>
      </div>

      <Link
        href="/admin/perfil"
        className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 shadow-xs ${
          hasPayoutAccount
            ? 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 hover:text-indigo-600'
            : 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
        }`}
      >
        <Wallet className="w-4 h-4" />
        <span>{hasPayoutAccount ? 'Gerenciar Conta de Recebimento' : 'Cadastrar Conta de Recebimento'}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

