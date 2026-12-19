'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TbArrowRight, TbLoader2 } from 'react-icons/tb';
import { getPartnershipRequests, type PartnershipRequest } from '@/lib/api';
import { formatDate, partnerTypeLabels } from '@/components/admin/partners/partner-meta';
import { PartnerStatusBadge } from '@/components/admin/partners/status-badge';

/** Resumo das propostas de parceria no painel; o acompanhamento completo fica em /admin/parceiros. */
export function DashboardPartnershipRequests() {
  const [requests, setRequests] = useState<PartnershipRequest[]>();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const data = await getPartnershipRequests();
        if (active) {
          setRequests(data);
          setHasError(false);
        }
      } catch {
        if (active) setHasError(true);
      }
    }

    void refresh();
    const timer = window.setInterval(() => void refresh(), 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const pending = requests?.filter((r) => r.status === 'new' || r.status === 'contacting') ?? [];
  const newCount = requests?.filter((r) => r.status === 'new').length ?? 0;

  return (
    <section aria-labelledby="partnership-requests-title" className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 id="partnership-requests-title" className="text-sm font-semibold">Propostas de parceria</h2>
          {newCount > 0 && (
            <span className="rounded bg-primary px-1.5 text-[11px] font-medium tabular-nums text-primary-foreground">
              {newCount} {newCount === 1 ? 'nova' : 'novas'}
            </span>
          )}
        </div>
        <Link href="/admin/parceiros" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
          Ver todas
          <TbArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </header>

      {hasError && <p role="alert" className="px-4 py-3 text-[13px] text-red-700 dark:text-red-300">Não foi possível atualizar as propostas.</p>}
      {!hasError && !requests && (
        <p role="status" className="flex items-center gap-2 px-4 py-4 text-[13px] text-muted-foreground">
          <TbLoader2 aria-hidden="true" className="size-4 animate-spin" />
          Carregando propostas…
        </p>
      )}
      {!hasError && requests && pending.length === 0 && (
        <p className="px-4 py-4 text-[13px] text-muted-foreground">Nenhuma proposta aguardando retorno.</p>
      )}
      {pending.length > 0 && (
        <ul className="divide-y divide-border">
          {pending.slice(0, 4).map((request) => (
            <li key={request.id}>
              <Link href="/admin/parceiros" className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{request.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {partnerTypeLabels[request.partner_type] ?? 'Outro'} · {request.email}
                  </span>
                </span>
                <PartnerStatusBadge status={request.status} />
                <time dateTime={request.created_at} className="hidden w-20 shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:block">
                  {formatDate(request.created_at)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
