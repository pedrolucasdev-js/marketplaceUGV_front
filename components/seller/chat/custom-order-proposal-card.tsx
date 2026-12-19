'use client';

import { ChatAvatar } from './chat-avatar';
import { useRef, useState } from 'react';
import { TbCalendarEvent, TbCircleCheck, TbClockHour3, TbTag, TbX } from 'react-icons/tb';
import { formatBRL } from '@/lib/currency';
import { resolveFileUrl, startProposalCheckout, verifyAsaasProposalPayment } from '@/lib/api';
import { CustomOrderProposal } from './types';
import { usePlatformFeeCents } from '@/components/product/price-fee-summary';

interface CustomOrderProposalCardProps {
  proposal: CustomOrderProposal;
  isCurrentUserSeller: boolean;
  author?: string;
  avatar?: string | null;
  onUpdateStatus?: (status: CustomOrderProposal['status'] | 'approved') => Promise<void> | undefined;
  onEdit?: (proposal: CustomOrderProposal) => void;
  onDelete?: (proposalId: string) => Promise<void>;
}

export function CustomOrderProposalCard({
  proposal, isCurrentUserSeller, author, avatar, onUpdateStatus, onEdit, onDelete,
}: CustomOrderProposalCardProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedStage, setConfirmedStage] = useState<'deposit' | 'balance' | null>(null);
  const total = Math.round(proposal.budget * 100);
  const deposit = Math.ceil(total / 2);
  // Mesma taxa fixa da loja, cobrada uma vez no sinal. Depois de gerado o sinal, vale a taxa gravada na proposta.
  const { feeCents: currentFeeCents } = usePlatformFeeCents();
  const feeCents = proposal.platformFeeCents ?? (proposal.status === 'pending' ? currentFeeCents ?? 0 : 0);
  const references = proposal.referenceImages ?? [];
  const stage = proposal.status === 'pending' ? 'deposit' : 'balance';
  const paid = proposal.paymentEnabled && proposal.status === 'completed';
  const hasDeposit = proposal.paymentEnabled && ['in_progress', 'delivered'].includes(proposal.status);
  const awaitingApproval = proposal.paymentEnabled && proposal.status === 'balance_paid';
  const status = paid ? 'Proposta concluída'
    : proposal.status === 'release_pending' ? 'Repasse do sinal em processamento'
    : awaitingApproval ? 'Pagamento final confirmado · liberando sinal'
    : proposal.status === 'delivered' ? 'Aguardando saldo'
      : hasDeposit ? 'Sinal confirmado'
        : proposal.status === 'rejected' ? 'Proposta recusada'
          : proposal.status === 'pending' ? 'Proposta pendente'
            : proposal.status === 'completed' ? 'Proposta concluída' : 'Em andamento';
  const badge = paid || hasDeposit ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-900';
  const canPay = proposal.paymentEnabled && !isCurrentUserSeller &&
    (proposal.status === 'pending' || proposal.status === 'delivered');
  const canDeliver = proposal.paymentEnabled && isCurrentUserSeller && proposal.status === 'in_progress';
  const canApprove = awaitingApproval && !isCurrentUserSeller;
  const canManage = isCurrentUserSeller && proposal.status === 'pending' && proposal.canManage;
  // Exclusão vale até o sinal ser pago; o servidor confere de novo antes de excluir.
  const canDelete = isCurrentUserSeller && (proposal.canDelete ?? proposal.canManage ?? false);
  const depositLocked = isCurrentUserSeller && proposal.paymentEnabled && !canDelete &&
    ['in_progress', 'delivered', 'balance_paid', 'release_pending', 'completed'].includes(proposal.status);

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
      <button type="button" onClick={() => dialog.current?.showModal()} className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-3 text-left hover:bg-violet-100/75 sm:gap-5 sm:p-4" aria-haspopup="dialog">
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-violet-200 text-violet-700 sm:size-14">
          <ChatAvatar url={avatar} name={author} />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-bold text-violet-700">{author ? 'Proposta de ' + author : 'Proposta personalizada'}</span>
          <span className="mt-0.5 block break-words text-sm font-bold text-slate-950 sm:text-base">UGC personalizado · {proposal.title}</span>
          <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5"><TbTag className="size-4" />{formatBRL(proposal.budget)}</span>
            <span className="flex items-center gap-1.5"><TbCalendarEvent className="size-4" />Prazo de {proposal.deadlineDays} dias</span>
          </span>
        </span>
        <span className={`col-span-2 inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${badge}`}>
          {paid || hasDeposit ? <TbCircleCheck className="size-4" /> : <TbClockHour3 className="size-4" />}{status}
        </span>
      </button>
      <dialog ref={dialog} aria-label="Pedido personalizado UGC" className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-950 shadow-2xl backdrop:bg-black/60" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div className="p-4 sm:p-5">
          <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <h2 className="mr-auto flex items-center gap-2 text-sm font-bold text-teal-800 sm:text-base">Pedido Personalizado UGC</h2>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge}`}>{status}</span>
            <button type="button" aria-label="Fechar proposta" onClick={() => dialog.current?.close()} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><TbX className="size-4" /></button>
          </header>
          <h3 className="mt-3 break-words text-lg font-bold">{proposal.title}</h3>
          <p className="text-sm text-slate-600">Categoria: <strong className="text-slate-900">{proposal.category}</strong></p>
          {proposal.description && <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{proposal.description}</p>}
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-100 p-3"><dt className="text-xs font-bold uppercase text-slate-600">Orçamento</dt><dd className="mt-0.5 text-lg font-bold text-teal-700">{formatBRL(proposal.budget)}</dd></div>
            <div className="rounded-xl bg-slate-100 p-3"><dt className="text-xs font-bold uppercase text-slate-600">Prazo estimado</dt><dd className="mt-0.5 flex items-center gap-2 text-base font-bold"><TbCalendarEvent className="size-4 text-teal-700" />{proposal.deadlineDays} dia(s)</dd></div>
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
          {proposal.paymentEnabled && (
            <dl className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <div className="flex justify-between gap-3"><dt>Sinal (50%)</dt><dd className="font-mono">{formatBRL(deposit / 100)}</dd></div>
              {feeCents > 0 && <div className="flex justify-between gap-3"><dt>Taxa da plataforma (no sinal)</dt><dd className="font-mono">+ {formatBRL(feeCents / 100)}</dd></div>}
              <div className="flex justify-between gap-3"><dt>Saldo final</dt><dd className="font-mono">{formatBRL((total - deposit) / 100)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-slate-200 pt-1 font-bold text-slate-800">
                <dt>{isCurrentUserSeller ? 'Cliente paga no total' : 'Total a pagar'}</dt><dd className="font-mono">{formatBRL((total + feeCents) / 100)}</dd>
              </div>
              {isCurrentUserSeller && <div className="flex justify-between gap-3 font-semibold text-emerald-700"><dt>Você recebe</dt><dd className="font-mono">{formatBRL(total / 100)}</dd></div>}
            </dl>
          )}
          {proposal.paymentEnabled && !paid && <p className="mt-2 text-xs text-slate-600">O sinal fica retido pela plataforma e só é repassado ao vendedor depois da entrega e do pagamento final. O saldo final vai direto para o vendedor.</p>}
          {isCurrentUserSeller && awaitingApproval && <p className="mt-2 text-xs text-slate-600">Pagamento final confirmado. O sinal será transferido automaticamente para sua conta Asaas assim que estiver liquidado.</p>}
          {canApprove && <p className="mt-2 text-xs text-slate-600">O repasse do sinal é automático. Use o botão abaixo apenas se ele não for concluído.</p>}
          <footer className="mt-3 flex flex-wrap gap-2">
            {canManage && onEdit && <button type="button" disabled={busy} onClick={() => {
              dialog.current?.close();
              onEdit(proposal);
            }} className="rounded-xl border border-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-60">Editar proposta</button>}
            {canDelete && onDelete && <button type="button" disabled={busy} onClick={() => {
              if (window.confirm('Excluir esta proposta da conversa? O cliente não poderá mais pagar o sinal.')) {
                void act(async () => {
                  await onDelete(proposal.id);
                  dialog.current?.close();
                });
              }
            }} className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">Excluir proposta</button>}
            {canPay && confirmedStage !== stage && <button type="button" disabled={busy} onClick={() => void act(() => startProposalCheckout(proposal.id, stage))} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60"><TbCircleCheck className="size-4" />{stage === 'deposit' ? 'Pagar sinal' : 'Pagar saldo final'}</button>}
            {canDeliver && <button type="button" disabled={busy} onClick={() => void act(() => onUpdateStatus?.('delivered'))} className="flex-1 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60">{busy ? 'Salvando…' : 'Marcar entrega como pronta'}</button>}
            {canApprove && <button type="button" disabled={busy} onClick={() => void act(() => onUpdateStatus?.('approved'))} className="flex-1 rounded-xl bg-teal-800 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-60">{busy ? 'Liberando…' : 'Liberar repasse do sinal'}</button>}
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Fechar</button>
          </footer>
          {depositLocked && onDelete && <p className="mt-2 text-xs text-slate-500">Propostas com sinal pago não podem ser excluídas.</p>}
          {canPay && confirmedStage !== stage && <button type="button" disabled={busy} onClick={() => void act(async () => {
            await verifyAsaasProposalPayment(proposal.id, stage);
            setConfirmedStage(stage);
          })} className="mt-2 text-sm font-semibold text-teal-800 underline disabled:opacity-60">Já paguei, verificar pagamento</button>}
          {canPay && confirmedStage === stage && <p role="status" className="mt-2 text-sm text-teal-800">Pagamento confirmado pelo Asaas.</p>}
          {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
