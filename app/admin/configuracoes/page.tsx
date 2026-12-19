'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { TbArrowRight, TbInfoCircle, TbLoader2, TbLock, TbRotate2 } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { getPlatformSettings, updatePlatformSettings, type PlatformSettingsData } from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { cn } from '@/lib/utils';

const MAX_CENTS = 99_999_999;
const PRESETS = [0, 100, 200, 500];

function parseMoney(input: string) {
  // Aceita "1.234,56" (ponto como milhar) e "12.50" (ponto como decimal).
  const raw = input.trim();
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

function centsToInput(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',');
}

function formatCents(cents: number) {
  return formatBRL(cents / 100);
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function SettingRow({ title, description, children }: { title: string; description: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 px-5 py-5 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] md:gap-8">
      <div>
        <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
        <div className="mt-1 text-xs leading-5 text-muted-foreground">{description}</div>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export default function AdminConfiguracoesPage() {
  const { user } = useAuth();
  const canEdit = Boolean(user?.masterrole || user?.role === 'admin');
  const [settings, setSettings] = useState<PlatformSettingsData | null>(null);
  const [feeInput, setFeeInput] = useState('');
  const [subtotalInput, setSubtotalInput] = useState('100,00');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const feeCents = parseMoney(feeInput);
  const subtotalCents = parseMoney(subtotalInput) ?? 0;
  const currentCents = settings ? (settings.is_active ? settings.fee_amount_cents : 0) : 0;
  const isDirty = settings !== null && feeCents !== null && feeCents !== currentCents;
  const invalid = feeInput.trim() !== '' && (feeCents === null || feeCents > MAX_CENTS);
  const previewCents = feeCents ?? currentCents;
  const feeShare = subtotalCents + previewCents > 0 ? (previewCents / (subtotalCents + previewCents)) * 100 : 0;

  useEffect(() => {
    if (!canEdit) return;
    let active = true;
    getPlatformSettings()
      .then(({ data }) => {
        if (!active) return;
        setSettings(data);
        setFeeInput(centsToInput(data.is_active ? data.fee_amount_cents : 0));
      })
      .catch(() => {
        if (active) setError('Não foi possível carregar a taxa da plataforma.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [canEdit]);

  function changeFee(value: string) {
    setFeeInput(value);
    setError('');
    setSaved(false);
  }

  function discard() {
    if (settings) changeFee(centsToInput(currentCents));
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    if (feeCents === null || feeCents > MAX_CENTS) {
      setError('Informe um valor entre R$ 0,00 e R$ 999.999,99 com até duas casas decimais.');
      return;
    }
    if (!isDirty) return;

    setIsSaving(true);
    setError('');
    try {
      const { data } = await updatePlatformSettings(feeCents);
      setSettings(data);
      setFeeInput(centsToInput(data.is_active ? data.fee_amount_cents : 0));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a taxa.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!canEdit) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
          <TbLock aria-hidden="true" className="mb-3 size-5 text-muted-foreground" />
          <h1 className="font-semibold">Acesso restrito</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            A taxa da plataforma pode ser alterada por usuários Master e administradores.
          </p>
          <Link href="/admin/dashboard" className="mt-4 inline-block text-[13px] font-medium text-primary hover:underline">
            Voltar ao painel
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header className="border-b border-border pb-5">
        <p className="text-xs text-muted-foreground">Administração</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground">Taxas da plataforma</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Defina quanto a plataforma cobra do comprador em cada pedido. Alterações valem apenas para pedidos criados depois de salvar.
        </p>
      </header>

      {isLoading ? (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-8 text-[13px] text-muted-foreground">
          <TbLoader2 aria-hidden="true" className="size-4 animate-spin" />
          Carregando configurações…
        </p>
      ) : !settings ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 px-5 py-4 text-[13px] text-red-700 dark:text-red-300">
          {error || 'Não foi possível carregar a taxa da plataforma.'}
        </p>
      ) : (
        <>
          {/* Resumo da configuração em vigor */}
          <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
            <div className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Taxa em vigor</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-card-foreground">{formatCents(currentCents)}</dd>
            </div>
            <div className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Cobrança</dt>
              <dd className="mt-1.5">
                <span
                  className={cn(
                    'inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-xs font-medium',
                    currentCents > 0
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-border bg-muted text-muted-foreground',
                  )}
                >
                  <span aria-hidden="true" className={cn('size-1.5 rounded-full', currentCents > 0 ? 'bg-emerald-500' : 'bg-zinc-400')} />
                  {currentCents > 0 ? 'Ativa' : 'Desativada'}
                </span>
              </dd>
            </div>
            <div className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Última alteração</dt>
              <dd className="mt-1 text-[13px] font-medium tabular-nums text-card-foreground">{formatDateTime(settings.updated_at)}</dd>
            </div>
          </dl>

          <form onSubmit={handleSave} className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
            <div className="border-b border-border px-5 py-3 sm:px-6">
              <h2 className="text-sm font-semibold">Taxa de serviço</h2>
            </div>

            <fieldset disabled={isSaving} className="divide-y divide-border">
              <SettingRow
                title="Valor por pedido"
                description={
                  <>
                    Valor fixo somado ao total do comprador, cobrado uma vez por pedido pago, independente da quantidade de itens.
                    Use <span className="font-medium text-foreground">R$ 0,00</span> para desativar a cobrança.
                  </>
                }
              >
                <label htmlFor="fee-amount" className="sr-only">Valor fixo em reais</label>
                <div
                  className={cn(
                    'flex h-9 items-center overflow-hidden rounded-lg border bg-background shadow-xs transition-colors focus-within:ring-2',
                    invalid ? 'border-red-500 focus-within:ring-red-500/30' : 'border-input focus-within:border-ring focus-within:ring-ring/30',
                  )}
                >
                  <span className="flex h-full items-center border-r border-input bg-muted/50 px-3 text-[13px] text-muted-foreground">R$</span>
                  <input
                    id="fee-amount"
                    inputMode="decimal"
                    autoComplete="off"
                    value={feeInput}
                    onChange={(e) => changeFee(e.target.value)}
                    aria-invalid={invalid}
                    aria-describedby="fee-help"
                    required
                    className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm tabular-nums text-foreground outline-none"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Valores rápidos">
                  {PRESETS.map((cents) => (
                    <button
                      key={cents}
                      type="button"
                      onClick={() => changeFee(centsToInput(cents))}
                      className={cn(
                        'h-7 cursor-pointer rounded-lg border px-2.5 text-xs tabular-nums transition-colors',
                        feeCents === cents
                          ? 'border-primary bg-primary/5 font-medium text-foreground'
                          : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {cents === 0 ? 'Sem taxa' : formatCents(cents)}
                    </button>
                  ))}
                </div>
                <p id="fee-help" className={cn('mt-2 text-xs', invalid ? 'text-red-700 dark:text-red-300' : 'text-muted-foreground')}>
                  {invalid ? 'Valor inválido. Use até duas casas decimais, por exemplo 2,50.' : 'Entre R$ 0,00 e R$ 999.999,99.'}
                </p>
              </SettingRow>

              <SettingRow
                title="Simulação"
                description="Veja como o pedido fica para o comprador com o valor digitado. Altere o subtotal para testar outros cenários."
              >
                <div className="rounded-lg border border-border">
                  <label className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 text-[13px]">
                    <span className="text-muted-foreground">Subtotal do pedido</span>
                    <span className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">R$</span>
                      <input
                        inputMode="decimal"
                        value={subtotalInput}
                        onChange={(e) => setSubtotalInput(e.target.value)}
                        aria-label="Subtotal de exemplo"
                        className="h-7 w-24 rounded-md border border-input bg-background px-2 text-right text-[13px] tabular-nums outline-none focus-visible:border-ring"
                      />
                    </span>
                  </label>
                  <dl className="space-y-1.5 px-3 py-2.5 text-[13px]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Taxa da plataforma</dt>
                      <dd className="tabular-nums">{formatCents(previewCents)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-border pt-1.5 font-semibold">
                      <dt>Total do comprador</dt>
                      <dd className="tabular-nums">{formatCents(subtotalCents + previewCents)}</dd>
                    </div>
                  </dl>
                  <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
                    A taxa representa <span className="font-medium tabular-nums text-foreground">{feeShare.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span> do total pago.
                  </p>
                </div>
              </SettingRow>
            </fieldset>

            {/* Barra de ações */}
            <footer className="flex flex-col gap-3 border-t border-border bg-muted/40 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-h-5 text-xs" aria-live="polite">
                {error ? (
                  <span role="alert" className="text-red-700 dark:text-red-300">{error}</span>
                ) : saved ? (
                  <span className="text-emerald-700 dark:text-emerald-400">Taxa salva. Ela vale para os próximos pedidos.</span>
                ) : isDirty && feeCents !== null ? (
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <TbInfoCircle aria-hidden="true" className="size-3.5" />
                    Alteração pendente:
                    <span className="tabular-nums text-foreground">{formatCents(currentCents)}</span>
                    <TbArrowRight aria-hidden="true" className="size-3" />
                    <span className="font-medium tabular-nums text-foreground">{formatCents(feeCents)}</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Nenhuma alteração pendente.</span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={discard}
                  disabled={!isDirty || isSaving}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <TbRotate2 aria-hidden="true" className="size-3.5" />
                  Descartar
                </button>
                <button
                  type="submit"
                  disabled={!isDirty || invalid || isSaving}
                  className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving && <TbLoader2 aria-hidden="true" className="size-3.5 animate-spin" />}
                  {isSaving ? 'Salvando…' : 'Salvar alteração'}
                </button>
              </div>
            </footer>
          </form>
        </>
      )}
    </main>
  );
}
