'use client';

import { useEffect, useState } from 'react';
import { TbInfoCircle, TbLoader2 } from 'react-icons/tb';
import { getPlatformFee } from '@/lib/api';
import { formatBRL } from '@/lib/currency';

let feeRequest: Promise<number> | null = null;

/** Busca a taxa uma vez por carregamento de página e reaproveita entre formulários. */
function loadFeeCents() {
  feeRequest ??= getPlatformFee()
    .then(({ data }) => data.fee_amount_cents)
    .catch((error) => {
      feeRequest = null;
      throw error;
    });
  return feeRequest;
}

export function usePlatformFeeCents() {
  const [feeCents, setFeeCents] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadFeeCents()
      .then((value) => active && setFeeCents(value))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  return { feeCents, failed };
}

/** Mostra ao vendedor quanto o cliente paga: preço do produto + taxa fixa da plataforma. */
export function PriceFeeSummary({ price }: { price: string | number }) {
  const { feeCents, failed } = usePlatformFeeCents();
  const priceCents = Math.max(0, Math.round((Number(String(price).replace(',', '.')) || 0) * 100));
  // Pedidos gratuitos não pagam taxa (mesma regra do checkout).
  const appliedFeeCents = priceCents > 0 ? feeCents ?? 0 : 0;

  return (
    <div
      aria-live="polite"
      className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs text-slate-700 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-zinc-300"
    >
      {failed ? (
        <p className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
          <TbInfoCircle className="size-3.5 shrink-0" aria-hidden="true" />
          Não foi possível carregar a taxa da plataforma agora.
        </p>
      ) : feeCents === null ? (
        <p className="flex items-center gap-1.5 text-slate-500">
          <TbLoader2 className="size-3.5 animate-spin" aria-hidden="true" />
          Calculando valor final…
        </p>
      ) : (
        <>
          <dl className="space-y-1">
            <div className="flex justify-between gap-3">
              <dt>Você recebe</dt>
              <dd className="font-mono font-semibold">{formatBRL(priceCents / 100)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Taxa da plataforma</dt>
              <dd className="font-mono">+ {formatBRL(appliedFeeCents / 100)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-indigo-200/70 pt-1.5 text-sm font-bold text-indigo-700 dark:border-indigo-800 dark:text-indigo-300">
              <dt>Valor final:</dt>
              <dd className="font-mono">{formatBRL((priceCents + appliedFeeCents) / 100)}</dd>
            </div>
          </dl>
          {appliedFeeCents > 0 && (
            <p className="mt-1.5 text-[10px] leading-snug text-slate-500 dark:text-zinc-500">
              A taxa é fixa e cobrada uma vez por pedido, mesmo com vários itens no carrinho.
            </p>
          )}
        </>
      )}
    </div>
  );
}
