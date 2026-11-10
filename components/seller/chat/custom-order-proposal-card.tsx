'use client';

import { useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, Sparkles, Tag, X } from 'lucide-react';
import { formatBRL } from '@/lib/currency';
import { resolveFileUrl, startProposalCheckout } from '@/lib/api';
import { CustomOrderProposal } from './types';

interface CustomOrderProposalCardProps {
  proposal: CustomOrderProposal;
  isCurrentUserSeller: boolean;
  author?: string;
  avatar?: string | null;
  onUpdateStatus?: (status: CustomOrderProposal['status']) => Promise<void> | undefined;
}

export function CustomOrderProposalCard({
  proposal, isCurrentUserSeller, author, avatar, onUpdateStatus,
}: CustomOrderProposalCardProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = Math.round(proposal.budget * 100);
  const deposit = Math.ceil(total / 2);
  const references = proposal.referenceImages ?? [];
  const stage = proposal.status === 'pending' ? 'deposit' : 'balance';
  const paid = proposal.paymentEnabled && proposal.status === 'completed';
  const hasDeposit = proposal.paymentEnabled && ['in_progress', 'delivered'].includes(proposal.status);
  const status = paid ? 'Pagamento confirmado'
    : proposal.status === 'delivered' ? 'Aguardando saldo'
    : hasDeposit ? 'Sinal confirmado'
    : proposal.status === 'rejected' ? 'Proposta recusada'
    : proposal.status === 'pending' ? 'Proposta pendente'
    : proposal.status === 'completed' ? 'Proposta concluída' : 'Em andamento';
  const badge = paid || hasDeposit ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-900';
  const canPay = proposal.paymentEnabled && !isCurrentUserSeller &&
    (proposal.status === 'pending' || proposal.status === 'delivered');
  const canDeliver = proposal.paymentEnabled && isCurrentUserSeller && proposal.status === 'in_progress';

  async function act(action: () => Promise<void> | undefined) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir esta ação.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-3 text-left hover:bg-violet-100/75 sm:gap-5 sm:p-4" aria-haspopup="dialog">
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-200 text-violet-700 sm:size-14">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveFileUrl(avatar)} alt="" className="size-full object-cover" />
          ) : <Sparkles className="size-5" />}
        </span>
        <span className="min-w-0 flex-1 sm:border-l sm:border-violet-200 sm:pl-5">
          <span className="block text-xs font-bold text-violet-700">{author ? 'Proposta de ' + author : 'Proposta personalizada'}</span>
          <span className="mt-0.5 block break-words text-sm font-bold text-slate-950 sm:text-base">UGC personalizado · {proposal.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5"><Tag className="size-4" />{formatBRL(proposal.budget)}</span>
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />Prazo de {proposal.deadlineDays} dias</span>
          </span>
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${badge}`}>
          {paid || hasDeposit ? <CheckCircle2 className="size-4" /> : <Clock3 className="size-4" />}{status}
        </span>
      </button>
      <dialog ref={dialog} aria-label="Pedido personalizado UGC" className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-950 shadow-2xl backdrop:bg-black/60" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="p-4 sm:p-5">
          <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <h2 className="mr-auto flex items-center gap-2 text-sm font-bold text-teal-800 sm:text-base"><Sparkles className="size-5" />Pedido Personalizado UGC</h2>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge}`}>{status}</span>
            <button type="button" aria-label="Fechar proposta" onClick={() => dialog.current?.close()} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><X className="size-4" /></button>
          </header>
          <h3 className="mt-3 break-words text-lg font-bold">{proposal.title}</h3>
          <p className="text-sm text-slate-600">Categoria: <strong className="text-slate-900">{proposal.category}</strong></p>
          {proposal.description && <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{proposal.description}</p>}
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-100 p-3"><dt className="text-xs font-bold uppercase text-slate-600">Orçamento</dt><dd className="mt-0.5 text-lg font-bold text-teal-700">{formatBRL(proposal.budget)}</dd></div>
            <div className="rounded-xl bg-slate-100 p-3"><dt className="text-xs font-bold uppercase text-slate-600">Prazo estimado</dt><dd className="mt-0.5 flex items-center gap-2 text-base font-bold"><CalendarDays className="size-4 text-teal-700" />{proposal.deadlineDays} dia(s)</dd></div>
          </dl>
          {references.length > 0 && <section className="mt-4">
            <h4 className="mb-2 text-xs font-bold uppercase text-slate-600">Fotos de referência ({references.length})</h4>
            <div className="space-y-2">
              {references.map((reference, index) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={index} src={resolveFileUrl(reference)} alt={`Foto de referência ${index + 1}`} className="max-h-80 w-full rounded-xl bg-slate-100 object-contain" />
              ))}
            </div>
          </section>}
          {proposal.paymentEnabled && <p className="mt-4 text-xs text-slate-600">Sinal de {formatBRL(deposit / 100)} · Saldo de {formatBRL((total - deposit) / 100)}</p>}
          {isCurrentUserSeller && proposal.status === 'delivered' && <p className="mt-2 text-xs text-slate-600">Envie o arquivo final após a confirmação do saldo.</p>}
          <footer className="mt-3 flex gap-2">
            {canPay && <button type="button" disabled={busy} onClick={() => void act(() => startProposalCheckout(proposal.id, stage))} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60"><CheckCircle2 className="size-4" />{busy ? 'Abrindo pagamento…' : stage === 'deposit' ? 'Pagar sinal' : 'Pagar saldo final'}</button>}
            {canDeliver && <button type="button" disabled={busy} onClick={() => void act(() => onUpdateStatus?.('delivered'))} className="flex-1 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60">{busy ? 'Salvando…' : 'Marcar entrega como pronta'}</button>}
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Fechar</button>
          </footer>
          {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
