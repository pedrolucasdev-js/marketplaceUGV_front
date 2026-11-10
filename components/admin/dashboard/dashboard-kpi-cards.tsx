'use client';

import React from 'react';
import { ShoppingBag, DollarSign, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { formatBRL } from '@/lib/currency';

interface DashboardKpiCardsProps {
  salesStats: {
    totalOrders: number;
    totalBRLEarned: number;
    totalItemsSold: number;
    averageTicket: number;
    totalPlatformFee: number;
    totalNetRevenue: number;
    platformFeeRate: number;
    netRate: number;
  };
}

export function DashboardKpiCards({ salesStats }: DashboardKpiCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card className="border-slate-200 shadow-xs bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-xs font-semibold text-slate-500">Vendas Concluídas</span>
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <ShoppingBag className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-black text-slate-900">{salesStats.totalOrders}</div>
          <p className="text-[11px] text-slate-400 mt-1">{salesStats.totalItemsSold} itens faturados</p>
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-xs bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-xs font-semibold text-slate-500">Faturamento Bruto</span>
          <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
            <DollarSign className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            {formatBRL(salesStats.totalBRLEarned)}
          </div>
        </CardContent>
      </Card>

      <Card className="border-emerald-200/80 shadow-xs bg-gradient-to-b from-emerald-50/40 to-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <span className="text-xs font-bold text-emerald-800">Seu Repasse Integral</span>
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
            <Wallet className="w-4 h-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600">
            {formatBRL(salesStats.totalBRLEarned)}
          </div>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">Valor a receber na conta</p>
        </CardContent>
      </Card>
    </div>
  );
}

