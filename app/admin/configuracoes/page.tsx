'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Sliders,
  ShieldCheck,
  Percent,
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { getPlatformSettings, updatePlatformSettings, PlatformSettingsData } from '@/lib/api';

export default function AdminConfiguracoesPage() {
  const { user } = useAuth();
  const isMasterUser = Boolean(user?.masterrole || user?.role === 'admin');

  const [settings, setSettings] = useState<PlatformSettingsData | null>(null);
  const [feeInput, setFeeInput] = useState<string>('2.5');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    let isCancelled = false;
    getPlatformSettings()
      .then((res) => {
        if (!isCancelled && res.data) {
          setSettings(res.data);
          setFeeInput(String(res.data.fee_percentage));
        }
      })
      .catch(() => { })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFee = parseFloat(feeInput.replace(',', '.'));

    if (isNaN(parsedFee) || parsedFee < 0 || parsedFee > 100) {
      showToast('Por favor, informe uma porcentagem válida entre 0% e 100%.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await updatePlatformSettings(parsedFee);
      setSettings(res.data);
      setFeeInput(String(res.data.fee_percentage));
      showToast('Configuração de taxa da plataforma atualizada com sucesso!');
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao atualizar configurações da plataforma.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isMasterUser) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-1">Acesso Restrito ao Master</h2>
        <p className="text-xs text-slate-500 max-w-md mb-6 leading-relaxed">
          Esta área é reservada exclusivamente para o proprietário com privilégio Master (masterrole) para gestão das taxas operacionais do marketplace.
        </p>
        <Link
          href="/admin/dashboard"
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          Voltar ao Painel
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6 font-sans">
      {/* Toast Notificação */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Configurações da Plataforma
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gerencie as taxas globais de serviço aplicadas de forma transparente no sistema.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="min-h-[250px] flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          <span>Carregando configurações do banco de dados...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {/* Card Principal de Alteração de Taxa */}
          <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Taxa de Serviço da Plataforma
                </h2>
                <p className="text-[11px] text-slate-500">
                  Percentual somado no checkout do comprador estilo serviço (iFood)
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 flex items-center justify-between">
                  <span>Porcentagem da Taxa (%)</span>
                  <span className="text-[10px] text-slate-400">Padrão do sistema: 2.50%</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={feeInput}
                    onChange={(e) => setFeeInput(e.target.value)}
                    required
                    className="w-full h-11 pl-4 pr-10 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-bold focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <div className="absolute right-3 text-slate-400 font-bold text-sm">
                    %
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 space-y-1.5">
                <span className="font-bold text-slate-800 text-[11px] block">
                  Simulação de Cobrança com a Taxa Atual ({feeInput || '0'}%):
                </span>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Item anunciado pelo criador:</span>
                  <span className="font-bold text-slate-900">R$ 100,00</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Repasse direto ao vendedor:</span>
                  <span className="font-bold text-emerald-600">R$ 100,00 (100% integral)</span>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200">
                  <span>Total cobrado do comprador:</span>
                  <span className="font-black text-indigo-600 text-xs">
                    R$ {(100 + (100 * (parseFloat(feeInput) || 0)) / 100).toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Gravando no Banco SQL Server...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Salvar Nova Taxa</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Lateral Informativa */}
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Privacidade das Taxas</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                As taxas foram totalmente ocultadas da interface para clientes e vendedores. Apenas o valor final total de checkout é processado.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

