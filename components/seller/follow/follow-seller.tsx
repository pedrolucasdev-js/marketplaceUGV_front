'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { TbCheck, TbClock, TbLoader2, TbLock, TbShieldCheck, TbUserPlus, TbUsers, TbUserX } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import {
  FollowState,
  getFollowStatus,
  getSellerPublicFollowers,
  PublicFollowersPage,
  resolveFileUrl,
  requestFollowSeller,
  unfollowSeller,
} from '@/lib/api';

const INTRO_MAX = 300;

/**
 * Estado do vínculo "seguir" do usuário logado com um vendedor.
 * Passe enabled=false quando o estado vier de um componente pai (evita consulta duplicada).
 */
export function useFollowState(sellerId: number, enabled = true) {
  const { user } = useAuth();
  const isSelf = !!user && user.user_id === sellerId;
  const [state, setState] = useState<FollowState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || !user || isSelf) return;
    try {
      const res = await getFollowStatus(sellerId);
      setState(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível consultar o vendedor.');
    }
  }, [enabled, user, isSelf, sellerId]);

  useEffect(() => {
    let active = true;
    if (!enabled || !user || isSelf) return;
    getFollowStatus(sellerId)
      .then((res) => active && setState(res.data))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enabled, user, isSelf, sellerId]);

  const request = async (message?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await requestFollowSeller(sellerId, message);
      setState(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o pedido.');
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await unfollowSeller(sellerId);
      setState(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir.');
    } finally {
      setLoading(false);
    }
  };

  return { user, isSelf, state, loading, error, request, cancel, refresh };
}

export type FollowHook = ReturnType<typeof useFollowState>;

/** Botão compacto "Seguir" para a página do vendedor. */
export function FollowSellerButton({ follow, onRequestIntro }: { follow: FollowHook; onRequestIntro: () => void }) {
  const { user, isSelf, state, loading, cancel } = follow;
  if (isSelf) return null;

  const base =
    'px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed border';

  if (!user) {
    return (
      <Link href="/auth/login" className={`${base} bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600`}>
        <TbUserPlus className="w-4 h-4" />
        Entrar para seguir
      </Link>
    );
  }

  const status = state?.status ?? 'none';
  if (status === 'accepted') {
    return (
      <button
        type="button"
        onClick={() => {
          if (window.confirm('Deixar de seguir? Você não poderá mais enviar mensagens até ser aprovado de novo.')) {
            void cancel();
          }
        }}
        disabled={loading}
        className={`${base} bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200`}
        title="Clique para deixar de seguir"
      >
        {loading ? <TbLoader2 className="w-4 h-4 animate-spin" /> : <TbCheck className="w-4 h-4" />}
        Seguindo
      </button>
    );
  }
  if (status === 'pending') {
    return (
      <button
        type="button"
        onClick={() => void cancel()}
        disabled={loading}
        className={`${base} bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200`}
        title="Clique para cancelar o pedido"
      >
        {loading ? <TbLoader2 className="w-4 h-4 animate-spin" /> : <TbClock className="w-4 h-4" />}
        Aguardando aprovação
      </button>
    );
  }
  if (status === 'unavailable') {
    return (
      <span className={`${base} bg-slate-100 text-slate-500 border-slate-200 cursor-default`}>
        <TbUserX className="w-4 h-4" />
        Indisponível
      </span>
    );
  }
  const waiting = status === 'rejected' && !!state?.retry_at;
  return (
    <button
      type="button"
      onClick={onRequestIntro}
      disabled={loading || waiting}
      className={`${base} bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600`}
      title={waiting ? `Você poderá pedir de novo em ${new Date(state!.retry_at!).toLocaleDateString('pt-BR')}` : undefined}
    >
      <TbUserPlus className="w-4 h-4" />
      Seguir
    </button>
  );
}

/**
 * Painel exibido no lugar do campo de mensagem enquanto o cliente não foi aprovado.
 * Explica a regra e permite pedir para seguir com uma apresentação curta.
 */
export function FollowGatePanel({ follow, sellerName }: { follow: FollowHook; sellerName: string }) {
  const { user, state, loading, error, request, cancel } = follow;
  const [intro, setIntro] = useState('');

  if (!user) {
    return (
      <GateShell icon={<TbLock className="w-5 h-5" />} title="Entre para conversar">
        <p>Para sua segurança, só clientes aprovados pelo vendedor podem enviar mensagens.</p>
        <Link href="/auth/login" className="inline-block mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">
          Entrar na conta
        </Link>
      </GateShell>
    );
  }

  const status = state?.status ?? 'none';

  if (status === 'pending') {
    return (
      <GateShell icon={<TbClock className="w-5 h-5" />} title="Pedido enviado" tone="amber">
        <p>
          @{sellerName} precisa aprovar seu pedido para seguir. Assim que aprovar, você recebe uma notificação e
          pode enviar mensagens aqui.
        </p>
        <button
          type="button"
          onClick={() => void cancel()}
          disabled={loading}
          className="mt-2 text-[11px] font-semibold text-slate-500 underline cursor-pointer"
        >
          Cancelar pedido
        </button>
      </GateShell>
    );
  }

  if (status === 'unavailable') {
    return (
      <GateShell icon={<TbUserX className="w-5 h-5" />} title="Conversa indisponível" tone="slate">
        <p>Não é possível enviar mensagens para este vendedor no momento.</p>
      </GateShell>
    );
  }

  const retryAt = status === 'rejected' && state?.retry_at ? new Date(state.retry_at) : null;
  if (retryAt) {
    return (
      <GateShell icon={<TbUserX className="w-5 h-5" />} title="Pedido não aprovado" tone="slate">
        <p>O vendedor não aprovou seu pedido. Você poderá pedir de novo em {retryAt.toLocaleDateString('pt-BR')}.</p>
      </GateShell>
    );
  }

  return (
    <GateShell icon={<TbShieldCheck className="w-5 h-5" />} title={`Siga @${sellerName} para conversar`}>
      <p>
        Para sua segurança, o vendedor aprova quem pode enviar mensagens. Conte em poucas palavras o que você procura.
      </p>
      <textarea
        value={intro}
        onChange={(e) => setIntro(e.target.value.slice(0, INTRO_MAX))}
        rows={2}
        placeholder="Ex.: Quero um chapéu personalizado para meu jogo."
        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 resize-none"
      />
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-400">
          {intro.length}/{INTRO_MAX}
        </span>
        <button
          type="button"
          onClick={() => void request(intro)}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {loading ? <TbLoader2 className="w-3.5 h-3.5 animate-spin" /> : <TbUserPlus className="w-3.5 h-3.5" />}
          Pedir para seguir
        </button>
      </div>
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </GateShell>
  );
}

function GateShell({
  icon,
  title,
  tone = 'indigo',
  children,
}: {
  icon: React.ReactNode;
  title: string;
  tone?: 'indigo' | 'amber' | 'slate';
  children: React.ReactNode;
}) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    slate: 'bg-slate-100 text-slate-500 border-slate-200',
  };
  return (
    <div className="border-t border-slate-200 bg-slate-50 px-4 py-4 shrink-0">
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${tones[tone]}`}>{icon}</div>
        <div className="min-w-0 flex-1 text-xs text-slate-600 leading-relaxed">
          <h5 className="text-sm font-bold text-slate-900 mb-0.5">{title}</h5>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Modal com a apresentação, usado pelo botão "Seguir" fora do chat. */
export function FollowIntroModal({
  follow,
  sellerName,
  onClose,
}: {
  follow: FollowHook;
  sellerName: string;
  onClose: () => void;
}) {
  const { loading, error, request, state } = follow;
  const [intro, setIntro] = useState('');

  useEffect(() => {
    if (state?.status === 'pending' || state?.status === 'accepted') onClose();
  }, [state?.status, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 space-y-3 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="follow-intro-title"
      >
        <h3 id="follow-intro-title" className="text-lg font-bold text-slate-900">
          Seguir @{sellerName}
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          O vendedor aprova quem pode enviar mensagens e pedidos personalizados. Uma apresentação curta ajuda na
          aprovação (opcional).
        </p>
        <textarea
          value={intro}
          onChange={(e) => setIntro(e.target.value.slice(0, INTRO_MAX))}
          rows={3}
          autoFocus
          placeholder="Ex.: Quero encomendar um mapa para meu servidor."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white resize-none"
        />
        {error && <p className="text-[11px] text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void request(intro)}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? <TbLoader2 className="w-3.5 h-3.5 animate-spin" /> : <TbUserPlus className="w-3.5 h-3.5" />}
            Enviar pedido
          </button>
        </div>
      </div>
    </div>
  );
}

/** Seguidores aprovados do vendedor, carregados pelo perfil público. */
export function useSellerFollowers(sellerId: number, refreshKey?: string) {
  const [data, setData] = useState<PublicFollowersPage | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!sellerId) return;
    getSellerPublicFollowers(sellerId)
      .then((res) => {
        if (!active) return;
        setData(res.data);
        setError(null);
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Não foi possível carregar os seguidores.'));
    return () => {
      active = false;
    };
  }, [sellerId, refreshKey]);

  const loadMore = async () => {
    if (!data || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await getSellerPublicFollowers(sellerId, data.page + 1);
      setData({ ...res.data, followers: [...data.followers, ...res.data.followers] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar mais seguidores.');
    } finally {
      setLoadingMore(false);
    }
  };

  const hasMore = !!data && data.followers.length < data.total;
  return { data, total: data?.total ?? null, error, loadMore, loadingMore, hasMore };
}

export type SellerFollowersHook = ReturnType<typeof useSellerFollowers>;

/** Grade com os seguidores aprovados, para a aba "Seguidores" do perfil do vendedor. */
export function SellerFollowersGrid({ followers, sellerName }: { followers: SellerFollowersHook; sellerName: string }) {
  const { data, error, loadMore, loadingMore, hasMore } = followers;

  if (error && !data) {
    return <p className="text-xs text-red-600 py-8 text-center">{error}</p>;
  }
  if (!data) {
    return (
      <div className="py-12 flex justify-center">
        <TbLoader2 className="w-6 h-6 animate-spin text-indigo-600" />
      </div>
    );
  }
  if (data.followers.length === 0) {
    return (
      <div className="py-14 text-center space-y-2 rounded-3xl border border-dashed border-slate-200 dark:border-zinc-800">
        <TbUsers className="w-9 h-9 mx-auto text-slate-300 dark:text-zinc-600" />
        <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">@{sellerName} ainda não tem seguidores</p>
        <p className="text-xs text-slate-500 dark:text-zinc-500">Seja o primeiro a seguir esta loja.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {data.followers.map((f) => {
          const card = (
            <>
              <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 overflow-hidden flex items-center justify-center text-white text-sm font-bold shrink-0">
                {f.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveFileUrl(f.avatar_url)} alt="" className="w-full h-full object-cover" />
                ) : (
                  f.username.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">@{f.username}</p>
                <p className="text-[10px] text-slate-500 dark:text-zinc-500 truncate">
                  {f.is_seller ? 'Criador • ' : ''}segue desde{' '}
                  {new Date(f.following_since).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}
                </p>
              </div>
            </>
          );
          const cls =
            'flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#12141c]';
          return (
            <li key={f.user_id}>
              {f.is_seller ? (
                <Link href={`/client/vendedor/${f.user_id}`} className={`${cls} hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors`}>
                  {card}
                </Link>
              ) : (
                <div className={cls}>{card}</div>
              )}
            </li>
          );
        })}
      </ul>
      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loadingMore && <TbLoader2 className="w-3.5 h-3.5 animate-spin" />}
            Ver mais seguidores
          </button>
        </div>
      )}
    </div>
  );
}
