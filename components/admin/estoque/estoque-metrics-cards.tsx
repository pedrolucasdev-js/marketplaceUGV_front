'use client';

import React from 'react';
import { TbBoxMultiple, TbCircleCheck, TbClock, TbFileCode2, TbCurrencyDollar } from 'react-icons/tb';
import { formatBRL } from '@/lib/currency';
import { SensitiveValue } from '@/components/hide-values';

interface EstoqueMetricsCardsProps {
  metrics: {
    total: number;
    published: number;
    paused: number;
    review: number;
    with3D: number;
    totalBRLValue: number;
  };
}

export function EstoqueMetricsCards({ metrics }: EstoqueMetricsCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
      <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
          <TbBoxMultiple className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-muted-foreground font-medium block">Total Itens</span>
          <span className="text-xl font-semibold text-foreground">{metrics.total}</span>
        </div>
      </div>

      <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <TbCircleCheck className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-muted-foreground font-medium block">Publicados (No Ar)</span>
          <span className="text-xl font-semibold text-emerald-600">{metrics.published}</span>
        </div>
      </div>

      <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-muted border border-border text-muted-foreground flex items-center justify-center shrink-0">
          <TbClock className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-muted-foreground font-medium block">Pausados (Rascunho)</span>
          <span className="text-xl font-semibold text-foreground">{metrics.paused}</span>
        </div>
      </div>

      <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
          <TbFileCode2 className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-muted-foreground font-medium block">Com Modelo 3D</span>
          <span className="text-xl font-semibold text-cyan-700">{metrics.with3D}</span>
        </div>
      </div>

      <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3 col-span-2 lg:col-span-1">
        <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <TbCurrencyDollar className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-muted-foreground font-medium block">Valor em Catálogo (R$)</span>
          <span className="text-xl font-semibold text-emerald-600">
            <SensitiveValue>{formatBRL(metrics.totalBRLValue)}</SensitiveValue>
          </span>
        </div>
      </div>
    </div>
  );
}

