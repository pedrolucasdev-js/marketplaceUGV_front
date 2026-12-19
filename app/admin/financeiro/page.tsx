'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { TbAlertCircle, TbArrowBarToDown, TbArrowRight, TbRosetteDiscountCheck, TbCircleCheck, TbClock, TbCreditCard, TbEye, TbEyeOff, TbHourglass, TbKey, TbBuildingBank, TbLoader2, TbLock, TbPigMoney, TbRefresh, TbShieldCheck, TbArrowsSplit, TbUserCheck, TbWallet, TbX, TbCircleX } from 'react-icons/tb';
import {
  getAsaasSellerFinance,
  getPlatformFee,
  getSellerWithdrawals,
  requestSellerWithdrawal,
  updateWithdrawalPixKey,
  type AsaasSellerFinance,
  type WithdrawalDestination,
  type SellerWithdrawalsData,
  type WithdrawalStatus,
} from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { useHiddenValues } from '@/lib/hide-values';
import { AdminPageHeader, adminButton } from '@/components/admin/admin-page';
import { SensitiveValue } from '@/components/hide-values';

const statusInfo: Record<WithdrawalStatus, { label: string; className: string; icon: typeof TbClock }> = {
  requested: { label: 'Enviando', className: 'bg-sky-50 text-sky-700 ring-sky-200', icon: TbLoader2 },
  processing: { label: 'Em processamento', className: 'bg-amber-50 text-amber-700 ring-amber-200', icon: TbHourglass },
  done: { label: 'Concluído', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: TbCircleCheck },
  failed: { label: 'Falhou', className: 'bg-rose-50 text-rose-700 ring-rose-200', icon: TbCircleX },
  cancelled: { label: 'Cancelado', className: 'bg-muted text-muted-foreground ring-slate-200', icon: TbCircleX },
};

const pixTypeLabel = { CPF: 'CPF', CNPJ: 'CNPJ', EMAIL: 'E-mail', PHONE: 'Celular', EVP: 'Chave aleatória' } as const;

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });

/** "1.234,56" → 123456 centavos. */
function parseMoney(input: string) {
  const digits = input.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

function formatInput(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function SellerFinancePage() {
  const [finance, setFinance] = useState<AsaasSellerFinance>();
  const [withdrawals, setWithdrawals] = useState<SellerWithdrawalsData>();
  const [feeCents, setFeeCents] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [revision, setRevision] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [toast, setToast] = useState<string>();
  const { hidden, toggle: toggleHidden, mask } = useHiddenValues();

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      getAsaasSellerFinance(controller.signal),
      getSellerWithdrawals(controller.signal),
    ]).then(([financeResult, withdrawalResult]) => {
      if (controller.signal.aborted) return;
      if (financeResult.status === 'fulfilled') setFinance(financeResult.value);
      if (withdrawalResult.status === 'fulfilled') setWithdrawals(withdrawalResult.value);
      const failure = [financeResult, withdrawalResult].find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
      setError(failure ? (failure.reason instanceof Error ? failure.reason.message : 'Não foi possível consultar seus valores.') : undefined);
      setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    getPlatformFee().then(({ data }) => setFeeCents(data.fee_amount_cents)).catch(() => undefined);
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const ready = finance?.state === 'ready';
  const balance = ready ? finance.balance : 0;
  const hasOpenWithdrawal = withdrawals?.withdrawals.some((w) => w.status === 'requested') ?? false;
  const blocker = !withdrawals?.accountReady || finance?.state === 'unconfigured'
    ? 'Conclua o cadastro da conta de recebimento para liberar saques.'
    : !withdrawals.pixKey && !withdrawals.accountHolder
      ? 'Cadastre uma chave Pix abaixo para receber os saques.'
      : hasOpenWithdrawal
        ? 'Você tem um saque sendo enviado. Aguarde a confirmação.'
        : balance < (withdrawals.minValue ?? 0)
          ? `O saque mínimo é ${formatBRL(withdrawals.minValue)}.`
          : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <AdminPageHeader
        title="Carteira"
        description="Seus ganhos com vendas, o que ainda está a caminho e os saques para a sua chave Pix."
        actions={
          <button type="button" onClick={refresh} disabled={loading} className={adminButton.secondary}>
            <TbRefresh aria-hidden="true" className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        }
      />

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <TbAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {finance?.state === 'unconfigured' && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div>
            <p className="font-semibold text-amber-900">Ative sua conta de recebimento</p>
            <p className="mt-1 text-sm text-amber-800">Sem ela você não recebe o valor das vendas nem consegue sacar.</p>
          </div>
          <Link href="/admin/perfil" className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700">
            Configurar agora
            <TbArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}

      {/* Saldo + ação de saque */}
      <section aria-label="Saldo" className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="relative flex items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TbPigMoney aria-hidden="true" className="size-4" />
              Disponível para saque
            </p>
            <button
              type="button"
              onClick={toggleHidden}
              aria-pressed={hidden}
              aria-label={hidden ? 'Mostrar valores' : 'Ocultar valores'}
              title={hidden ? 'Mostrar valores' : 'Ocultar valores'}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground"
            >
              {hidden ? <TbEyeOff aria-hidden="true" className="size-3.5" /> : <TbEye aria-hidden="true" className="size-3.5" />}
              {hidden ? 'Mostrar' : 'Ocultar'}
            </button>
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-foreground sm:text-4xl">
            {loading && !finance ? <span className="inline-block h-12 w-48 animate-pulse rounded-lg bg-muted align-middle" /> : mask(formatBRL(balance))}
          </p>
          {ready && (
            <p className="mt-2 text-xs text-muted-foreground">Saldo consultado no Asaas em {dateTime(finance.updatedAt)}</p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              disabled={Boolean(blocker) || loading}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <TbArrowBarToDown aria-hidden="true" className="size-4" />
              Sacar via Pix
            </button>
            {blocker && !loading && <p className="text-[13px] text-muted-foreground">{blocker}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <MiniStat icon={TbHourglass} label="Aguardando crédito" value={ready ? mask(formatBRL(finance.pending)) : '—'} hint="Vendas pagas que o Asaas ainda vai liberar" />
          <MiniStat icon={TbRosetteDiscountCheck} label="Total já creditado" value={ready ? mask(formatBRL(finance.received)) : '—'} hint="Tudo que entrou na sua conta pelas vendas" />
          <MiniStat icon={TbBuildingBank} label="Total sacado" value={withdrawals ? mask(formatBRL(withdrawals.totals.withdrawn)) : '—'} hint={withdrawals?.totals.inProgress ? `${mask(formatBRL(withdrawals.totals.inProgress))} em andamento` : 'Saques concluídos para seu Pix'} />
        </div>
      </section>

      {ready && finance.pendingWithoutAmount > 0 && (
        <p className="text-xs text-muted-foreground">Há {finance.pendingWithoutAmount} repasse(s) aguardando o Asaas informar o valor.</p>
      )}

      {/* Destino */}
      <section aria-labelledby="destino" className="space-y-3">
        <div>
          <h2 id="destino" className="text-lg font-semibold text-foreground">Onde você recebe</h2>
          <p className="mt-1 text-sm text-muted-foreground">Na hora do saque você escolhe um destes destinos.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-5">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                <TbKey aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Minha chave Pix</h3>
                <p className="mt-0.5 font-mono text-sm text-muted-foreground">
                  {withdrawals?.pixKey ? withdrawals.pixKey.masked : 'Nenhuma chave cadastrada'}
                </p>
                {withdrawals?.pixKey && <p className="mt-0.5 text-xs text-muted-foreground">{pixTypeLabel[withdrawals.pixKey.type]}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPixModalOpen(true)}
              disabled={!withdrawals}
              className="shrink-0 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-violet-600 hover:bg-muted disabled:opacity-50"
            >
              {withdrawals?.pixKey ? 'Alterar' : 'Cadastrar'}
            </button>
          </div>
          <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
              <TbUserCheck aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Titular da conta Asaas</h3>
              <p className="mt-0.5 font-mono text-sm text-muted-foreground">
                {withdrawals?.accountHolder ? withdrawals.accountHolder.masked : withdrawals?.accountReady ? 'Documento indisponível no Asaas' : 'Conta de recebimento não configurada'}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">Pix para o CPF/CNPJ de quem cadastrou a conta. O documento precisa ter chave Pix em algum banco.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Histórico */}
      <section aria-labelledby="historico" className="space-y-4">
        <h2 id="historico" className="text-lg font-semibold text-foreground">Histórico de saques</h2>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {!withdrawals?.withdrawals.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              {loading ? 'Carregando…' : 'Você ainda não fez nenhum saque.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b border-border text-left text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Data</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Valor</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Destino</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {withdrawals.withdrawals.map((w) => {
                    const info = statusInfo[w.status] ?? statusInfo.processing;
                    const Icon = info.icon;
                    return (
                      <tr key={w.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{dateTime(w.requestedAt)}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-foreground">{mask(formatBRL(w.value))}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{w.pixKey}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${info.className}`}>
                            <Icon aria-hidden="true" className={`size-3.5 ${w.status === 'requested' ? 'animate-spin' : ''}`} />
                            {info.label}
                          </span>
                          {w.failureReason && <p className="mt-1 max-w-xs text-xs text-rose-600">{w.failureReason}</p>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <TbShieldCheck aria-hidden="true" className="size-4 text-emerald-600" />
          Todo saque e toda troca de chave pedem a sua senha. O dinheiro só vai para a sua chave Pix ou para o titular da conta Asaas. Você recebe uma notificação a cada pedido.
        </p>
      </section>

      {pixModalOpen && (
        <PixKeyModal
          current={withdrawals?.pixKey?.masked ?? null}
          onClose={() => setPixModalOpen(false)}
          onDone={(masked) => {
            setPixModalOpen(false);
            setToast(`Chave Pix ${masked} salva para os próximos saques.`);
            refresh();
          }}
        />
      )}

      {modalOpen && withdrawals && (withdrawals.pixKey || withdrawals.accountHolder) && (
        <WithdrawModal
          balance={balance}
          minValue={withdrawals.minValue}
          pixKey={withdrawals.pixKey?.masked ?? null}
          accountHolder={withdrawals.accountHolder?.masked ?? null}
          onClose={() => setModalOpen(false)}
          onDone={(value) => {
            setModalOpen(false);
            setToast(`Saque de ${formatBRL(value)} solicitado. Você pode acompanhar o status abaixo.`);
            refresh();
          }}
        />
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-xl bg-zinc-900 p-4 text-sm text-white shadow-2xl">
          <TbCircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, hint }: { icon: typeof TbClock; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <Icon aria-hidden="true" className="size-4 text-violet-600" />
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function WithdrawModal({
  balance, minValue, pixKey, accountHolder, onClose, onDone,
}: {
  balance: number;
  minValue: number;
  pixKey: string | null;
  accountHolder: string | null;
  onClose: () => void;
  onDone: (value: number) => void;
}) {
  const balanceCents = Math.round(balance * 100);
  const minCents = Math.round(minValue * 100);
  const [amount, setAmount] = useState(formatInput(balanceCents));
  const [password, setPassword] = useState('');
  const [destination, setDestination] = useState<WithdrawalDestination>(pixKey ? 'pix_key' : 'account_holder');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const cents = parseMoney(amount);
  const options = [
    { value: 'pix_key' as const, title: 'Minha chave Pix', detail: pixKey, icon: TbKey },
    { value: 'account_holder' as const, title: 'Titular da conta Asaas', detail: accountHolder, icon: TbUserCheck },
  ].filter((option) => option.detail);
  const invalid = cents < minCents ? `Mínimo de ${formatBRL(minValue)}.` : cents > balanceCents ? 'Valor acima do saldo disponível.' : null;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && !submitting && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (invalid || !password || submitting) return;
    setSubmitting(true);
    setError(undefined);
    try {
      const { data } = await requestSellerWithdrawal(cents, password, destination);
      onDone(data.value);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível solicitar o saque.');
      setPassword('');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="withdraw-title" className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="withdraw-title" className="text-lg font-semibold text-foreground">Sacar via Pix</h2>
            <p className="mt-1 text-sm text-muted-foreground">Disponível: <strong className="text-foreground"><SensitiveValue>{formatBRL(balance)}</SensitiveValue></strong></p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Fechar" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            <TbX className="size-5" />
          </button>
        </div>

        <label htmlFor="withdraw-amount" className="mt-6 block text-sm font-medium text-foreground">Valor do saque</label>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">R$</span>
            <input
              id="withdraw-amount"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(formatInput(parseMoney(e.target.value)))}
              disabled={submitting}
              aria-invalid={Boolean(invalid)}
              aria-describedby="withdraw-amount-hint"
              className="h-12 w-full rounded-xl border border-border pl-11 pr-4 text-lg font-semibold tabular-nums text-foreground outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/15 aria-[invalid=true]:border-rose-400"
            />
          </div>
          <button type="button" onClick={() => setAmount(formatInput(balanceCents))} disabled={submitting} className="h-12 rounded-xl border border-border px-3 text-sm font-semibold text-violet-700 hover:bg-violet-50">
            Tudo
          </button>
        </div>
        <p id="withdraw-amount-hint" className={`mt-1.5 text-xs ${invalid ? 'text-rose-600' : 'text-slate-500'}`}>
          {invalid ?? `Mínimo de ${formatBRL(minValue)}. O Asaas pode cobrar tarifa por transferência conforme o seu plano.`}
        </p>

        <fieldset className="mt-5">
          <legend className="text-sm font-medium text-foreground">Destino</legend>
          <div className="mt-1.5 grid gap-2">
            {options.map(({ value, title, detail, icon: Icon }) => (
              <label
                key={value}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${destination === value ? 'border-violet-500 bg-violet-50 ring-2 ring-violet-500/20' : 'border-border hover:bg-muted/50'
                  }`}
              >
                <input
                  type="radio"
                  name="destination"
                  value={value}
                  checked={destination === value}
                  onChange={() => setDestination(value)}
                  disabled={submitting}
                  className="size-4 accent-violet-600"
                />
                <Icon aria-hidden="true" className="size-5 shrink-0 text-violet-600" />
                <span className="text-sm">
                  <span className="block font-semibold text-foreground">{title}</span>
                  <span className="block font-mono text-muted-foreground">{detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label htmlFor="withdraw-password" className="mt-5 block text-sm font-medium text-foreground">Confirme com sua senha</label>
        <div className="relative mt-1.5">
          <TbLock aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="withdraw-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            className="h-12 w-full rounded-xl border border-border pl-11 pr-4 text-sm text-foreground outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/15"
          />
        </div>

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            <TbAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={Boolean(invalid) || !password || submitting}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? <TbLoader2 aria-hidden="true" className="size-4 animate-spin" /> : <TbArrowBarToDown aria-hidden="true" className="size-4" />}
          {submitting ? 'Enviando…' : `Sacar ${formatBRL(cents / 100)}`}
        </button>
      </form>
    </div>
  );
}

function PixKeyModal({ current, onClose, onDone }: { current: string | null; onClose: () => void; onDone: (masked: string) => void }) {
  const [pixKey, setPixKey] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && !submitting && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, submitting]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pixKey.trim() || !password || submitting) return;
    setSubmitting(true);
    setError(undefined);
    try {
      const { data } = await updateWithdrawalPixKey(pixKey.trim(), password);
      onDone(data.masked);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a chave Pix.');
      setPassword('');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="pix-title" className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="pix-title" className="text-lg font-semibold text-foreground">{current ? 'Alterar chave Pix' : 'Cadastrar chave Pix'}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{current ? <>Chave atual: <span className="font-mono">{current}</span></> : 'Para onde os seus saques serão enviados.'}</p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Fechar" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
            <TbX className="size-5" />
          </button>
        </div>

        <label htmlFor="pix-key" className="mt-6 block text-sm font-medium text-foreground">Chave Pix</label>
        <div className="relative mt-1.5">
          <TbKey aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="pix-key"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            disabled={submitting}
            placeholder="CPF, CNPJ, e-mail, celular ou chave aleatória"
            className="h-12 w-full rounded-xl border border-border pl-11 pr-4 text-sm text-foreground outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/15"
          />
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Celular com DDD, por exemplo (11) 98888-7777. Confira a chave: o Pix é enviado na hora.</p>

        <label htmlFor="pix-password" className="mt-5 block text-sm font-medium text-foreground">Confirme com sua senha</label>
        <div className="relative mt-1.5">
          <TbLock aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="pix-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            className="h-12 w-full rounded-xl border border-border pl-11 pr-4 text-sm text-foreground outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/15"
          />
        </div>

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            <TbAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!pixKey.trim() || !password || submitting}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? <TbLoader2 aria-hidden="true" className="size-4 animate-spin" /> : <TbShieldCheck aria-hidden="true" className="size-4" />}
          {submitting ? 'Salvando…' : 'Salvar chave Pix'}
        </button>
      </form>
    </div>
  );
}
