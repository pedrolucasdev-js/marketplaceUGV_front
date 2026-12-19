'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TbArrowRight, TbRefresh, TbWallet } from 'react-icons/tb';
import { getAsaasSellerFinance, type AsaasSellerFinance } from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { SensitiveValue } from '@/components/hide-values';

export function DashboardPayoutBanner() {
  const [finance, setFinance] = useState<AsaasSellerFinance>();
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getAsaasSellerFinance(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setFinance(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  return (
    <section className="space-y-3" aria-label="Recebimentos Asaas" aria-busy={loading}>
    <div className="grid min-h-[82px] gap-3 rounded-2xl border border-blue-200
           bg-[#edf3ff] bg-[url('/bannerwallet.png')] bg-no-repeat
           [background-size:auto_180px] [background-position:right_-125px_top_-55px]
           px-4 py-4
           lg:flex lg:items-center lg:justify-between lg:px-5
           lg:[background-size:auto_260px] lg:[background-position:78%_center]">
      <div>
        <p className="text-sm font-semibold text-foreground">Conta de recebimento Asaas</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {finance?.state === 'unconfigured'
            ? 'Conclua o cadastro no perfil para consultar seus recebimentos.'
            : 'Valores consultados diretamente na sua conta Asaas.'}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Link href="/admin/financeiro" className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700">
          <TbWallet className="h-4 w-4" />
          Carteira e saques
          <TbArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link href="/admin/perfil" className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground hover:text-indigo-600">
          Conta de recebimento
        </Link>
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p role="status" className="text-xs text-muted-foreground">
        {loading && 'Consultando valores no Asaas…'}
        {failed && 'Falha ao atualizar os valores do Asaas. Tente novamente.'}
        {!loading && !failed && finance?.state === 'ready' &&
          `Consultado em ${new Date(finance.updatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`}
      </p>
      <button type="button" disabled={loading} onClick={() => {
        setLoading(true);
        setFailed(false);
        setRevision(value => value + 1);
      }} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold disabled:opacity-50">
        <TbRefresh className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
        Atualizar valores
      </button>
    </div>
    {finance?.state === 'ready' && (
      <>
        <dl className="grid gap-3 sm:grid-cols-3">
          {[
            ['Saldo disponível', finance.balance, 'Saldo atual da conta Asaas'],
            ['Repasses creditados', finance.received, 'Splits liquidados e sinais de propostas repassados'],
            ['Aguardando crédito', finance.pending, 'Repasses com valor informado pelo Asaas'],
          ].map(([label, amount, description]) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4">
              <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground"><SensitiveValue>{formatBRL(Number(amount))}</SensitiveValue></dd>
              <dd className="mt-1 text-xs text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
        {finance.pendingWithoutAmount > 0 && (
          <p className="text-xs text-muted-foreground">
            Há {finance.pendingWithoutAmount} repasse(s) aguardando confirmação do valor pelo Asaas.
          </p>
        )}
        {failed && (
          <p className="text-xs text-muted-foreground">
            Última consulta bem-sucedida em {new Date(finance.updatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.
          </p>
        )}
      </>
    )}
    </section>
  );
}
