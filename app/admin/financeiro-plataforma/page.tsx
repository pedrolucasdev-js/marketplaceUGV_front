'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { TbAlertCircle, TbLock, TbReceipt, TbRefresh, TbRotate2, TbSearch, TbUsers } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { getPlatformFinance, type PlatformFinanceData, type PlatformFinancePeriod } from '@/lib/api';
import { AdminPageHeader, AdminStats } from '@/components/admin/admin-page';
import { useSensitiveMoney } from '@/components/hide-values';

const periods: { value: PlatformFinancePeriod; label: string }[] = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: '365d', label: '12 meses' },
  { value: 'all', label: 'Tudo' },
];

const percent = (part: number, total: number) => (total > 0 ? (part / total) * 100 : 0);

export default function PlatformFinancePage() {
  const { user } = useAuth();
  const canView = Boolean(user?.masterrole || user?.role === 'admin');
  const [period, setPeriod] = useState<PlatformFinancePeriod>('30d');
  const [data, setData] = useState<PlatformFinanceData>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const money = useSensitiveMoney();

  useEffect(() => {
    if (!canView) return;
    const controller = new AbortController();
    getPlatformFinance(period, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError(undefined);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o financeiro.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [canView, period, revision]);

  const sellers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.sellers ?? []).filter((s) => !term || s.username.toLowerCase().includes(term));
  }, [data, search]);

  if (!canView) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center">
        <TbLock className="mx-auto mb-4 size-8 text-muted-foreground" />
        <h1 className="text-xl font-semibold">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">O financeiro da plataforma é visível apenas para Master e administradores.</p>
        <Link href="/admin/dashboard" className="mt-5 inline-block text-sm font-semibold text-indigo-600">Voltar ao painel</Link>
      </div>
    );
  }

  const totals = data?.totals;
  const platformShare = totals ? percent(totals.platformRevenue, totals.gross) : 0;
  const topGross = data?.sellers[0]?.gross ?? 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <AdminPageHeader
        title="Financeiro da plataforma"
        description="Quanto a loja vendeu, quanto ficou com a plataforma e quanto foi repassado a cada vendedor."
        actions={
          <>
            <div role="group" aria-label="Período" className="flex gap-1">
              {periods.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={period === option.value}
                  onClick={() => {
                    setLoading(true);
                    setPeriod(option.value);
                  }}
                  className={`inline-flex h-7 cursor-pointer items-center rounded-lg px-2.5 text-[13px] transition-colors ${
                    period === option.value ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setRevision((value) => value + 1);
              }}
              disabled={loading}
              aria-label="Atualizar"
              title="Atualizar"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-input bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
            >
              <TbRefresh aria-hidden="true" className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </>
        }
      />

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <TbAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      <AdminStats
        className="grid-cols-1"
        items={[
          { label: 'Receita da plataforma', value: totals ? money(totals.platformRevenue) : '–', dot: 'bg-indigo-500', hint: 'Taxas fixas dos pedidos pagos' },
          { label: 'Volume vendido', value: totals ? money(totals.gross) : '–', dot: 'bg-violet-500', hint: totals ? `${totals.orders} pedidos · ticket médio ${money(totals.averageTicket)}` : undefined },
          { label: 'Repassado a vendedores', value: totals ? money(totals.sellersShare) : '–', dot: 'bg-emerald-500', hint: totals ? `${totals.activeSellers} vendedores com vendas` : undefined },
          {
            label: 'Saldo da conta principal',
            value: data ? (data.mainAccountBalance === null ? 'Indisponível' : money(data.mainAccountBalance)) : '–',
            dot: 'bg-amber-500',
            hint: 'Consultado agora no Asaas',
          },
        ]}
      />

      {totals && totals.gross > 0 && (
        <section aria-labelledby="divisao" className="rounded-xl border border-border bg-card p-5">
          <h2 id="divisao" className="text-sm font-semibold text-foreground">Para onde foi o dinheiro</h2>
          <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Plataforma ${platformShare.toFixed(1)}%, vendedores ${(100 - platformShare).toFixed(1)}%`}>
            <div className="bg-primary" style={{ width: `${platformShare}%` }} />
            <div className="bg-emerald-500" style={{ width: `${100 - platformShare}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-full bg-primary" />
              Plataforma <strong className="text-foreground">{money(totals.platformRevenue)}</strong> ({platformShare.toFixed(1).replace('.', ',')}%)
            </span>
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-full bg-emerald-500" />
              Vendedores <strong className="text-foreground">{money(totals.sellersShare)}</strong> ({(100 - platformShare).toFixed(1).replace('.', ',')}%)
            </span>
            {totals.refunds > 0 && (
              <span className="flex items-center gap-2 text-muted-foreground">
                <TbRotate2 aria-hidden="true" className="size-3.5 text-rose-500" />
                {totals.refunds} reembolso(s): <strong className="text-foreground">{money(totals.refunded)}</strong>
              </span>
            )}
            <span className="flex items-center gap-2 text-muted-foreground">
              <TbReceipt aria-hidden="true" className="size-3.5" />
              Sacado pelos vendedores: <strong className="text-foreground">{money(totals.withdrawn)}</strong>
            </span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Valores brutos registrados nos pedidos. As tarifas de processamento do Asaas são descontadas por ele de cada parte.
          </p>
        </section>
      )}

      <section aria-labelledby="por-vendedor" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="por-vendedor" className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <TbUsers aria-hidden="true" className="size-5 text-indigo-600" />
            Valores por vendedor
          </h2>
          <label className="relative">
            <span className="sr-only">Buscar vendedor</span>
            <TbSearch aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar vendedor"
              className="h-10 w-56 rounded-lg border border-border bg-input pl-9 pr-3 text-sm text-foreground outline-none focus:border-indigo-400"
            />
          </label>
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {!sellers.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">{loading ? 'Carregando…' : 'Nenhuma venda paga no período.'}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="border-b border-border text-left text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Vendedor</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Pedidos</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Vendido</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Taxa plataforma</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Recebido pelo vendedor</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Sacado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sellers.map((s) => (
                    <tr key={s.sellerId}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {s.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={s.avatarUrl} alt="" className="size-8 rounded-full object-cover" />
                          ) : (
                            <span className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-semibold uppercase text-indigo-700">{s.username.slice(0, 2)}</span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{s.username}</p>
                            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent(s.gross, topGross)}%` }} />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{s.orders}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">{money(s.gross)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-indigo-600">{money(s.platformFee)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-600">{money(s.sellerAmount)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {money(s.withdrawn)}
                        {s.refunded > 0 && <span className="block text-xs text-rose-500">{money(s.refunded)} reembolsado</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {data && (
          <p className="text-xs text-muted-foreground">
            Gerado em {new Date(data.generatedAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}. Considera pedidos da loja pagos ou reembolsados no período.
          </p>
        )}
      </section>
    </div>
  );
}
