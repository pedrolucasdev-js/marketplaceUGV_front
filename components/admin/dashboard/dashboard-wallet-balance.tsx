'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TbEye, TbEyeOff, TbLoader2, TbWallet } from 'react-icons/tb';
import { getAsaasSellerFinance, type AsaasSellerFinance } from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { useHiddenValues } from '@/lib/hide-values';

/** Saldo da carteira do vendedor, compacto, para o cabeçalho do painel. */
export function DashboardWalletBalance() {
  const [finance, setFinance] = useState<AsaasSellerFinance>();
  const [failed, setFailed] = useState(false);
  const { hidden, toggle, mask } = useHiddenValues();

  useEffect(() => {
    const controller = new AbortController();
    getAsaasSellerFinance(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setFinance(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const ready = finance?.state === 'ready' ? finance : undefined;
  const loading = !finance && !failed;

  let value: React.ReactNode;
  if (loading) value = <TbLoader2 aria-label="Carregando saldo" className="size-3.5 animate-spin text-muted-foreground" />;
  else if (ready) value = mask(formatBRL(ready.balance));
  else if (finance?.state === 'unconfigured') value = 'Configurar';
  else value = 'Indisponível';

  return (
    <div className="flex h-9 items-center rounded-lg border border-border bg-card shadow-xs">
      <Link
        href={finance?.state === 'unconfigured' ? '/admin/perfil' : '/admin/financeiro'}
        title={ready && ready.pending > 0 ? `A receber: ${mask(formatBRL(ready.pending))}` : 'Abrir carteira e saques'}
        className="flex h-full items-center gap-2 rounded-l-lg pl-2.5 pr-3 transition-colors hover:bg-muted/50"
      >
        <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <TbWallet aria-hidden="true" className="size-3.5" />
        </span>
        <span className="flex flex-col leading-none">
          <span className="whitespace-nowrap text-[10px] font-medium text-muted-foreground">Saldo disponível</span>
          <span className="mt-0.5 flex min-w-16 items-center whitespace-nowrap text-[13px] font-semibold tabular-nums text-foreground">{value}</span>
        </span>
      </Link>
      {ready && (
        <button
          type="button"
          onClick={toggle}
          aria-label={hidden ? 'Mostrar saldo' : 'Ocultar saldo'}
          title={hidden ? 'Mostrar saldo' : 'Ocultar saldo'}
          className="flex h-full cursor-pointer items-center rounded-r-lg border-l border-border px-2 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
          {hidden ? <TbEyeOff aria-hidden="true" className="size-3.5" /> : <TbEye aria-hidden="true" className="size-3.5" />}
        </button>
      )}
    </div>
  );
}
