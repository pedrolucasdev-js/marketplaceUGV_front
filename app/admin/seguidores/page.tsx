'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminPage, AdminPageHeader } from '@/components/admin/admin-page';
import { TbAlertCircle, TbBan, TbCheck, TbChevronRight, TbClock, TbLoader2, TbShieldCheck, TbShoppingBag, TbUserCheck, TbUserMinus, TbUsers, TbX } from 'react-icons/tb';
import {
  FollowerAction,
  FollowerEntry,
  FollowerListStatus,
  getFollowers,
  resolveFileUrl,
  respondToFollower,
} from '@/lib/api';
import { BrandLogo } from '@/components/brand/brand-logo';

const TABS: Array<{ id: FollowerListStatus; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'pending', label: 'Pedidos pendentes', icon: TbClock },
  { id: 'accepted', label: 'Seguidores aprovados', icon: TbUserCheck },
  { id: 'rejected', label: 'Recusados', icon: TbX },
  { id: 'blocked', label: 'Bloqueados', icon: TbBan },
];

const ACTION_LABELS: Record<FollowerAction, string> = {
  accept: 'aprovado',
  reject: 'recusado',
  block: 'bloqueado',
  unblock: 'desbloqueado',
  remove: 'removido',
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminSeguidoresPage() {
  const [tab, setTab] = useState<FollowerListStatus>('pending');
  const [entries, setEntries] = useState<FollowerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async (status: FollowerListStatus) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getFollowers(status);
      setEntries(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os seguidores.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getFollowers(tab)
      .then((res) => active && setEntries(res.data))
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Não foi possível carregar os seguidores.'))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [tab]);

  const changeTab = (next: FollowerListStatus) => {
    if (next === tab) return;
    setIsLoading(true);
    setError(null);
    setEntries([]);
    setTab(next);
  };

  const act = async (entry: FollowerEntry, action: FollowerAction) => {
    if (action === 'block' && !window.confirm(`Bloquear @${entry.follower.username}? Ele não poderá enviar mensagens nem pedir para seguir de novo.`)) return;
    if (action === 'remove' && !window.confirm(`Remover @${entry.follower.username}? A conversa fica bloqueada até você aprovar um novo pedido.`)) return;
    setBusyId(entry.follower.user_id);
    try {
      await respondToFollower(entry.follower.user_id, action);
      setEntries((prev) => prev.filter((e) => e.follow_id !== entry.follow_id));
      setToast(`@${entry.follower.username} ${ACTION_LABELS[action]}.`);
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível concluir a ação.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="text-foreground">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-800 text-xs font-semibold shadow-xl flex items-center gap-2">
          <TbCheck className="w-4 h-4 text-emerald-600" />
          {toast}
        </div>
      )}

      <AdminPage>
        <AdminPageHeader
          title="conexões"
          description="Clientes precisam pedir 
          para seguir e ter o pedido aprovado 
          antes de enviar mensagens ou pedidos 
          personalizados. Recusados podem pedir 
          de novo após 7 dias; bloqueados não."
        />

        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar seguidores">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => changeTab(id)}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors ${tab === id
                ? 'bg-muted font-medium text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
            >
              <Icon aria-hidden="true" className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <TbAlertCircle className="w-4 h-4" />
              {error}
            </span>
            <button onClick={() => load(tab)} className="px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 font-semibold cursor-pointer">
              Recarregar
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="bg-card rounded-xl p-12 border border-border flex flex-col items-center gap-3 text-muted-foreground">
            <BrandLogo size={56} />
            <span className="text-xs">Carregando...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="bg-card rounded-xl p-12 border border-border text-center text-xs text-muted-foreground">
            {tab === 'pending' ? 'Nenhum pedido aguardando sua resposta.' : 'Nada por aqui.'}
          </div>
        ) : (
          <ul className="space-y-3">
            {entries.map((entry) => {
              const { follower } = entry;
              const busy = busyId === follower.user_id;
              return (
                <li key={entry.follow_id} className="bg-card rounded-xl border border-border p-4 flex flex-wrap items-start gap-4">
                  <div className="w-11 h-11 rounded-full bg-muted overflow-hidden flex items-center justify-center text-sm font-semibold text-muted-foreground shrink-0">
                    {follower.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveFileUrl(follower.avatar_url)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      follower.username.slice(0, 1).toUpperCase()
                    )}
                  </div>

                  <div className="flex-1 min-w-[200px] space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">@{follower.username}</span>
                      {follower.account_status !== 'active' && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                          Conta {follower.account_status}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>Na plataforma desde {formatDate(follower.member_since)}</span>
                      <span className="flex items-center gap-1">
                        <TbShoppingBag className="w-3 h-3" />
                        {follower.purchases_from_you} {follower.purchases_from_you === 1 ? 'compra' : 'compras'} com você
                      </span>
                      <span>Pedido em {formatDate(entry.requested_at)}</span>
                    </div>
                    {entry.message && (
                      <p className="mt-1.5 text-xs text-foreground bg-muted/50 border border-border rounded-lg px-3 py-2 whitespace-pre-line break-words">
                        “{entry.message}”
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {busy && <TbLoader2 className="w-4 h-4 animate-spin text-indigo-600" />}
                    {(tab === 'pending' || tab === 'rejected') && (
                      <ActionButton tone="emerald" disabled={busy} onClick={() => act(entry, 'accept')} icon={TbUserCheck}>
                        Aprovar
                      </ActionButton>
                    )}
                    {tab === 'pending' && (
                      <ActionButton tone="slate" disabled={busy} onClick={() => act(entry, 'reject')} icon={TbX}>
                        Recusar
                      </ActionButton>
                    )}
                    {tab === 'accepted' && (
                      <ActionButton tone="slate" disabled={busy} onClick={() => act(entry, 'remove')} icon={TbUserMinus}>
                        Remover
                      </ActionButton>
                    )}
                    {tab !== 'blocked' ? (
                      <ActionButton tone="red" disabled={busy} onClick={() => act(entry, 'block')} icon={TbBan}>
                        Bloquear
                      </ActionButton>
                    ) : (
                      <ActionButton tone="slate" disabled={busy} onClick={() => act(entry, 'unblock')} icon={TbCheck}>
                        Desbloquear
                      </ActionButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </AdminPage>
    </div>
  );
}

function ActionButton({
  tone,
  icon: Icon,
  disabled,
  onClick,
  children,
}: {
  tone: 'emerald' | 'slate' | 'red';
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const tones = {
    emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600',
    slate: 'bg-card hover:bg-muted text-foreground border-border',
    red: 'bg-card hover:bg-red-50 text-red-600 border-red-200',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors ${tones[tone]}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {children}
    </button>
  );
}
