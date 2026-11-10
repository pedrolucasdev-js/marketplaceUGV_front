'use client';

import React from 'react';
import { Boxes, CheckCircle2, Clock, FileCode2, DollarSign } from 'lucide-react';
import { formatBRL } from '@/lib/currency';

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
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
          <Boxes className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-slate-500 font-medium block">Total Itens</span>
          <span className="text-xl font-black text-slate-900">{metrics.total}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-slate-500 font-medium block">Publicados (No Ar)</span>
          <span className="text-xl font-black text-emerald-600">{metrics.published}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-slate-500 font-medium block">Pausados (Rascunho)</span>
          <span className="text-xl font-black text-slate-700">{metrics.paused}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
          <FileCode2 className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-slate-500 font-medium block">Com Modelo 3D</span>
          <span className="text-xl font-black text-cyan-700">{metrics.with3D}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3 col-span-2 lg:col-span-1">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <DollarSign className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[11px] text-slate-500 font-medium block">Valor em Catálogo (R$)</span>
          <span className="text-xl font-black text-emerald-600">
            {formatBRL(metrics.totalBRLValue)}
          </span>
        </div>
      </div>
    </div>
  );
}

