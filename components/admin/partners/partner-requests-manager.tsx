'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { TbCheck, TbCopy, TbExternalLink, TbInbox, TbLoader2, TbMail, TbMessageCircle, TbPhone, TbRefresh, TbSearch, TbTrash } from 'react-icons/tb';
import {
  deletePartnershipRequest,
  getPartnershipRequests,
  updatePartnershipRequest,
  type PartnerType,
  type PartnershipRequest,
  type PartnershipStatus,
} from '@/lib/api';
import { ConfirmDeleteModal } from '@/components/ui/confirm-delete-modal';
import { cn } from '@/lib/utils';
import { formatDate, partnerTypeLabels, statusMeta, statusOrder } from './partner-meta';
import { PartnerStatusBadge } from './status-badge';

type StatusFilter = PartnershipStatus | 'all';

const controlClass =
  'h-8 rounded-lg border border-input bg-background px-2.5 text-[13px] text-foreground shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30';

function whatsappUrl(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
}

export function PartnerRequestsManager() {
  const [requests, setRequests] = useState<PartnershipRequest[]>();
  const [loadError, setLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<PartnerType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number>();

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setRequests(await getPartnershipRequests());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Carga inicial e atualização periódica das propostas.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = { all: 0, new: 0, contacting: 0, approved: 0, rejected: 0 };
    for (const item of requests ?? []) {
      result.all += 1;
      result[item.status] = (result[item.status] ?? 0) + 1;
    }
    return result;
  }, [requests]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (requests ?? []).filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.partner_type !== typeFilter) return false;
      if (!term) return true;
      return [item.name, item.email, item.phone ?? '', item.message].some((v) => v.toLowerCase().includes(term));
    });
  }, [requests, statusFilter, typeFilter, query]);

  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0];

  function replaceRequest(updated: PartnershipRequest) {
    setRequests((current) => current?.map((item) => (item.id === updated.id ? updated : item)));
  }

  function removeRequest(id: number) {
    // Seleciona a proposta vizinha para não deixar o detalhe vazio.
    const index = filtered.findIndex((item) => item.id === id);
    const next = filtered[index + 1] ?? filtered[index - 1];
    setSelectedId(next?.id);
    setRequests((current) => current?.filter((item) => item.id !== id));
  }

  const tabs: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'Todas' },
    ...statusOrder.map((s) => ({ value: s, label: statusMeta[s].label })),
  ];

  return (
    <div className="space-y-4">
      {/* Indicadores */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-5">
        {tabs.map((tab) => (
          <div key={tab.value} className="bg-card px-4 py-3">
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {tab.value !== 'all' && <span aria-hidden="true" className={cn('size-1.5 rounded-full', statusMeta[tab.value].dot)} />}
              {tab.value === 'all' ? 'Total' : tab.label}
            </dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-card-foreground">{requests ? counts[tab.value] : '–'}</dd>
          </div>
        ))}
      </dl>

      <section className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
        {/* Barra de filtros */}
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Filtrar por status" className="flex flex-wrap gap-1">
            {tabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors',
                    active ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                  )}
                >
                  {tab.label}
                  <span className="text-xs tabular-nums text-muted-foreground">{counts[tab.value]}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
              <TbSearch aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar nome, e-mail ou texto"
                aria-label="Buscar propostas"
                className={cn(controlClass, 'w-full pl-8')}
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as PartnerType | 'all')}
              aria-label="Filtrar por tipo"
              className={controlClass}
            >
              <option value="all">Todos os tipos</option>
              {(Object.keys(partnerTypeLabels) as PartnerType[]).map((type) => (
                <option key={type} value={type}>{partnerTypeLabels[type]}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={refreshing}
              title="Atualizar"
              aria-label="Atualizar propostas"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-input bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
            >
              <TbRefresh aria-hidden="true" className={cn('size-3.5', refreshing && 'animate-spin')} />
            </button>
          </div>
        </div>

        {loadError && (
          <p role="alert" className="border-b border-border bg-red-500/5 px-4 py-2.5 text-[13px] text-red-700 dark:text-red-300">
            Não foi possível atualizar as propostas. Tente novamente.
          </p>
        )}

        {!requests && !loadError && (
          <p role="status" className="flex items-center gap-2 px-4 py-10 text-[13px] text-muted-foreground">
            <TbLoader2 aria-hidden="true" className="size-4 animate-spin" />
            Carregando propostas…
          </p>
        )}

        {requests && filtered.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <TbInbox aria-hidden="true" className="size-6 text-muted-foreground" />
            <p className="text-[13px] text-muted-foreground">
              {requests.length === 0 ? 'Nenhuma proposta recebida ainda.' : 'Nenhuma proposta encontrada com esses filtros.'}
            </p>
          </div>
        )}

        {selected && (
          <div className="grid lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
            {/* Lista */}
            <ul className="max-h-[640px] divide-y divide-border overflow-y-auto border-b border-border lg:border-b-0 lg:border-r">
              {filtered.map((item) => {
                const active = item.id === selected.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'relative block w-full cursor-pointer px-4 py-3 text-left transition-colors',
                        active ? 'bg-muted' : 'hover:bg-muted/50',
                      )}
                    >
                      {active && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-primary" />}
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn('truncate text-[13px]', item.status === 'new' ? 'font-semibold' : 'font-medium')}>
                          {item.name}
                        </span>
                        <time dateTime={item.created_at} className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {formatDate(item.created_at)}
                        </time>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.message}</span>
                      <span className="mt-2 flex items-center gap-2">
                        <PartnerStatusBadge status={item.status} />
                        <span className="text-[11px] text-muted-foreground">{partnerTypeLabels[item.partner_type] ?? 'Outro'}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Detalhe */}
            <PartnerDetail key={selected.id} request={selected} onUpdated={replaceRequest} onDeleted={removeRequest} />
          </div>
        )}
      </section>
    </div>
  );
}

function PartnerDetail({
  request,
  onUpdated,
  onDeleted,
}: {
  request: PartnershipRequest;
  onUpdated: (r: PartnershipRequest) => void;
  onDeleted: (id: number) => void;
}) {
  const [notes, setNotes] = useState(request.admin_notes ?? '');
  const [saving, setSaving] = useState<'status' | 'notes'>();
  const [error, setError] = useState<string>();
  const [savedNotes, setSavedNotes] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  async function handleDelete() {
    setDeleting(true);
    setDeleteError(undefined);
    try {
      await deletePartnershipRequest(request.id);
      setConfirmOpen(false);
      onDeleted(request.id);
    } catch (err) {
      setConfirmOpen(false);
      setDeleteError(err instanceof Error ? err.message : 'Não foi possível excluir a proposta.');
    } finally {
      setDeleting(false);
    }
  }

  const notesDirty = notes.trim() !== (request.admin_notes ?? '').trim();
  const whatsapp = request.phone ? whatsappUrl(request.phone) : null;

  async function save(kind: 'status' | 'notes', data: { status?: PartnershipStatus; admin_notes?: string | null }) {
    setSaving(kind);
    setError(undefined);
    try {
      onUpdated(await updatePartnershipRequest(request.id, data));
      if (kind === 'notes') {
        setSavedNotes(true);
        window.setTimeout(() => setSavedNotes(false), 2000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSaving(undefined);
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(request.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Área de transferência indisponível.
    }
  }

  return (
    <article className="min-w-0">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold [overflow-wrap:anywhere]">{request.name}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {partnerTypeLabels[request.partner_type] ?? 'Outro'} · Proposta #{request.id} · recebida em {formatDate(request.created_at, true)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PartnerStatusBadge status={request.status} />
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={deleting}
            title="Excluir proposta"
            aria-label="Excluir proposta"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50 dark:hover:text-red-400"
          >
            <TbTrash aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      </header>
      {deleteError && (
        <p role="alert" className="border-b border-border bg-red-500/5 px-5 py-2.5 text-[13px] text-red-700 dark:text-red-300">
          {deleteError}
        </p>
      )}
      <ConfirmDeleteModal
        isOpen={confirmOpen}
        onClose={() => !deleting && setConfirmOpen(false)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Excluir proposta"
        description="A proposta, os dados de contato e as notas internas serão removidos."
        itemType={`Proposta #${request.id}`}
        itemName={request.name}
        itemDetails={request.email}
        confirmText="Excluir proposta"
      />

      <div className="space-y-6 px-5 py-5">
        {/* Contato */}
        <section>
          <h3 className="text-xs font-medium text-muted-foreground">Contato</h3>
          <dl className="mt-2 divide-y divide-border rounded-lg border border-border text-[13px]">
            <div className="flex items-center gap-3 px-3 py-2">
              <TbMail aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <dt className="sr-only">E-mail</dt>
              <dd className="min-w-0 flex-1 truncate">{request.email}</dd>
              <button type="button" onClick={copyEmail} title="Copiar e-mail" aria-label="Copiar e-mail" className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                {copied ? <TbCheck aria-hidden="true" className="size-3.5 text-emerald-600" /> : <TbCopy aria-hidden="true" className="size-3.5" />}
              </button>
              <a href={`mailto:${request.email}`} className="text-xs font-medium text-primary hover:underline">Enviar e-mail</a>
            </div>
            {request.phone && (
              <div className="flex items-center gap-3 px-3 py-2">
                <TbPhone aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                <dt className="sr-only">Telefone</dt>
                <dd className="min-w-0 flex-1 truncate tabular-nums">{request.phone}</dd>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    <TbMessageCircle aria-hidden="true" className="size-3" />
                    WhatsApp
                  </a>
                )}
              </div>
            )}
            {request.link && (
              <div className="flex items-center gap-3 px-3 py-2">
                <TbExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                <dt className="sr-only">Link</dt>
                <dd className="min-w-0 flex-1 truncate">
                  <a href={request.link} target="_blank" rel="noopener noreferrer nofollow" className="text-primary hover:underline">
                    {request.link}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Proposta */}
        <section>
          <h3 className="text-xs font-medium text-muted-foreground">Proposta</h3>
          <p className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-[13px] leading-6 [overflow-wrap:anywhere]">
            {request.message}
          </p>
        </section>

        {/* Status */}
        <section>
          <h3 className="text-xs font-medium text-muted-foreground">Status</h3>
          <div role="radiogroup" aria-label="Status da proposta" className="mt-2 inline-flex flex-wrap rounded-lg border border-border p-0.5">
            {statusOrder.map((status) => {
              const active = request.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!!saving}
                  onClick={() => !active && void save('status', { status })}
                  className={cn(
                    'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors disabled:cursor-not-allowed',
                    active ? 'bg-muted font-medium text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span aria-hidden="true" className={cn('size-1.5 rounded-full', statusMeta[status].dot)} />
                  {statusMeta[status].label}
                </button>
              );
            })}
            {saving === 'status' && <TbLoader2 aria-hidden="true" className="mx-2 my-auto size-3.5 animate-spin text-muted-foreground" />}
          </div>
          {request.updated_at !== request.created_at && (
            <p className="mt-1.5 text-xs text-muted-foreground">Última atualização em {formatDate(request.updated_at, true)}</p>
          )}
        </section>

        {/* Notas internas */}
        <section>
          <label htmlFor={`notes-${request.id}`} className="text-xs font-medium text-muted-foreground">
            Notas internas
          </label>
          <textarea
            id={`notes-${request.id}`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Registre contatos feitos, combinados e próximos passos. Visível apenas para a equipe."
            className="mt-2 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-[13px] leading-6 shadow-xs placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          />
          <div className="mt-2 flex items-center justify-end gap-3">
            {savedNotes && <span className="text-xs text-emerald-700 dark:text-emerald-400">Notas salvas</span>}
            {error && <span role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</span>}
            <button
              type="button"
              disabled={!notesDirty || !!saving}
              onClick={() => void save('notes', { admin_notes: notes })}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving === 'notes' && <TbLoader2 aria-hidden="true" className="size-3.5 animate-spin" />}
              Salvar notas
            </button>
          </div>
        </section>
      </div>
    </article>
  );
}
