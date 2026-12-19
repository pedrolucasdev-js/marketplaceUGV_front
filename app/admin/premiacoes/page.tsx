'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { TbArrowRight, TbCircleCheck, TbGift, TbLock, TbSpeakerphone, TbPackage, TbMessage, TbTrendingUp, TbTrophy, TbUserCircle, TbRocket } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { getSellerSales, type OrderItem } from '@/lib/api';
import { AdminPageHeader, AdminStats } from '@/components/admin/admin-page';

const milestones = [
  {
    file: 'placa-100k',
    goal: 100_000,
    title: '100 mil vendas',
    tier: 'Placa 100K',
    description: 'O primeiro grande marco: reconhecimento oficial por 100 mil vendas na plataforma.',
  },
  {
    file: 'placa-1m',
    goal: 1_000_000,
    title: '1 milhão de vendas',
    tier: 'Placa 1M',
    description: 'O topo da jornada: a placa que celebra 1 milhão de vendas e coloca você entre os maiores criadores.',
  },
] as const;

const collection = [
  { file: 'moletom', name: 'Moletom' },
  { file: 'bone', name: 'Boné' },
  { file: 'caneca', name: 'Caneca' },
  { file: 'pulseira', name: 'Pulseira' },
  { file: 'chaveiro', name: 'Chaveiro' },
];

const boosters = [
  { href: '/admin/produtos', icon: TbPackage, title: 'Publique mais produtos', text: 'Um catálogo maior abre mais portas para vender todos os dias.' },
  { href: '/admin/conversas', icon: TbMessage, title: 'Responda rápido', text: 'Respostas ágeis no chat viram encomendas e vendas.' },
  { href: '/admin/perfil', icon: TbUserCircle, title: 'Capriche no perfil', text: 'Um perfil completo transmite confiança para novos compradores.' },
  { href: '/admin/seguidores', icon: TbSpeakerphone, title: 'Engaje seguidores', text: 'Quem já te segue é o público mais propenso a comprar de novo.' },
];

const DAY_MS = 86_400_000;
const number = new Intl.NumberFormat('pt-BR');
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

function formatDuration(days: number) {
  if (days < 1) return 'menos de 1 dia';
  if (days < 60) return `${Math.ceil(days)} dias`;
  if (days < 730) return `${Math.round(days / 30)} meses`;
  return `${(days / 365).toFixed(1).replace('.', ',')} anos`;
}

export default function AdminPremiacoesPage() {
  const { user } = useAuth();
  const [sales, setSales] = useState<OrderItem[] | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getSellerSales()
      .then((res) => res.data ?? [])
      .catch(() => [] as OrderItem[])
      .then((data) => {
        if (cancelled) return;
        setFetchedAt(Date.now());
        setSales(data);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const completed = (sales ?? []).filter((s) => {
      if (s.order?.status !== 'completed') return false;
      if (!user || user.role === 'admin') return true;
      return s.seller_id === user.user_id || s.product?.creator_id === user.user_id;
    });
    const total = completed.reduce((acc, s) => acc + (s.quantity || 1), 0);
    const since = fetchedAt - 30 * DAY_MS;
    const last30 = completed
      .filter((s) => new Date(s.created_at).getTime() >= since)
      .reduce((acc, s) => acc + (s.quantity || 1), 0);
    return { total, last30, perDay: last30 / 30 };
  }, [sales, user, fetchedAt]);

  const isLoading = sales === null;
  const next = milestones.find((m) => stats.total < m.goal);
  const unlocked = milestones.filter((m) => stats.total >= m.goal).length;
  const remaining = next ? next.goal - stats.total : 0;
  const nextPct = next ? Math.min(100, (stats.total / next.goal) * 100) : 100;
  const eta = next && stats.perDay > 0 ? formatDuration(remaining / stats.perDay) : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <AdminPageHeader
        title="Premiações"
        description="Suas vendas concluídas são contadas automaticamente. Bata os marcos de 100 mil e 1 milhão de vendas e ganhe uma placa oficial de reconhecimento da UGC Creator Devs."
      />

      {/* Progresso */}
      <section
        aria-labelledby="premiacoes-titulo"
        className="rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6"
      >

        <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <TbTrophy aria-hidden="true" className="size-3.5" />
              Programa de reconhecimento
            </p>
            <h1 id="premiacoes-titulo" className="mt-2 text-balance text-xl font-semibold tracking-tight text-foreground">
              {next ? (
                <>Cada venda te aproxima da <span className="text-amber-600">{next.tier}</span></>
              ) : (
                <>Você conquistou todas as placas. Lendário!</>
              )}
            </h1>

            <div className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs text-muted-foreground">Suas vendas</p>
                  <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                    {isLoading ? <span className="inline-block h-10 w-32 animate-pulse rounded-lg bg-muted align-middle" /> : number.format(stats.total)}
                  </p>
                </div>
                {next && !isLoading && (
                  <p className="text-[13px] text-muted-foreground">
                    Meta: <strong className="font-semibold text-foreground">{number.format(next.goal)}</strong>
                  </p>
                )}
              </div>
              <div
                role="progressbar"
                aria-label={next ? `Progresso até ${next.title}` : 'Todas as placas conquistadas'}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(nextPct)}
                className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-amber-500 transition-[width] duration-1000 ease-out"
                  style={{ width: `${isLoading ? 0 : Math.max(nextPct, stats.total > 0 ? 1.5 : 0)}%` }}
                />
              </div>
              {!isLoading && next && (
                <p className="mt-2 text-[13px] text-muted-foreground">
                  {nextPct.toFixed(nextPct < 10 ? 2 : 1).replace('.', ',')}% concluído · faltam{' '}
                  <strong className="font-semibold text-foreground">{number.format(remaining)}</strong> vendas para a {next.tier}
                </p>
              )}
            </div>
          </div>

          {next && (
            <div className="relative mx-auto aspect-square w-full max-w-[220px]">
              <Image
                src={`/premiacao/${next.file}.png`}
                alt={`${next.tier} de ${next.title}`}
                fill
                priority
                sizes="320px"
                className="object-contain drop-shadow-md"
              />
            </div>
          )}
        </div>
      </section>

      {/* Indicadores */}
      <AdminStats
        className="grid-cols-1"
        items={[
          {
            label: 'Placas conquistadas',
            value: isLoading ? '–' : `${unlocked} de ${milestones.length}`,
            dot: 'bg-amber-500',
            hint: unlocked > 0 ? 'Parabéns pela conquista!' : 'Sua primeira placa está te esperando',
          },
          {
            label: 'Vendas nos últimos 30 dias',
            value: isLoading ? '–' : number.format(stats.last30),
            dot: 'bg-violet-500',
            hint: stats.perDay > 0 ? `Média de ${stats.perDay.toFixed(1).replace('.', ',')} vendas por dia` : 'Comece a vender para ver seu ritmo',
          },
          {
            label: next ? `Previsão para a ${next.tier}` : 'Previsão',
            value: isLoading ? '–' : next ? (eta ?? '—') : 'Concluído',
            dot: 'bg-emerald-500',
            hint: next ? (eta ? 'No ritmo dos últimos 30 dias' : 'Venda neste mês para calcular a previsão') : 'Todas as metas foram batidas',
          },
        ]}
      />

      {/* Marcos */}
      <section aria-labelledby="marcos-de-vendas" className="space-y-4">
        <div>
          <h2 id="marcos-de-vendas" className="text-xl font-semibold text-foreground">Marcos de vendas</h2>
          <p className="mt-1 text-sm text-muted-foreground">As placas oficiais que reconhecem os criadores que chegam mais longe.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {milestones.map((m, index) => {
            const done = stats.total >= m.goal;
            const current = next?.goal === m.goal;
            const pct = Math.min(100, (stats.total / m.goal) * 100);
            return (
              <article
                key={m.file}
                className={`relative flex flex-col overflow-hidden rounded-xl border bg-input p-5 transition-shadow hover:shadow-lg sm:flex-row sm:items-center sm:gap-5 ${
                  done ? 'border-emerald-300 dark:border-emerald-700' : current ? 'border-amber-300 dark:border-amber-600' : 'border-border'
                }`}
              >
                <div className="relative mx-auto mb-4 aspect-square w-40 shrink-0 sm:mx-0 sm:mb-0">
                  <Image
                    src={`/premiacao/${m.file}.webp`}
                    alt={`${m.tier} de ${m.title}`}
                    fill
                    sizes="160px"
                    className={`rounded-xl object-contain transition ${!done && !current ? 'opacity-60 grayscale' : ''}`}
                  />
                  {!done && !current && (
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid size-11 place-items-center rounded-full bg-zinc-900/80 text-white shadow-lg">
                        <TbLock aria-hidden="true" className="size-5" />
                      </span>
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Nível {index + 1} · {m.tier}</span>
                    <StatusBadge done={done} current={current} />
                  </div>
                  <h3 className="mt-1 text-xl font-semibold text-foreground">{m.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{m.description}</p>
                  <div className="mt-4">
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-[width] duration-1000 ease-out ${done ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${isLoading ? 0 : pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                      {isLoading ? 'Carregando…' : `${compact.format(Math.min(stats.total, m.goal))} / ${compact.format(m.goal)} vendas`}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Como acelerar */}
      <section aria-labelledby="acelere" className="space-y-4">
        <div>
          <h2 id="acelere" className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <TbRocket aria-hidden="true" className="size-5 text-violet-500" />
            Acelere sua jornada
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Ações simples que ajudam você a chegar à próxima placa mais rápido.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {boosters.map(({ href, icon: Icon, title, text }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col rounded-xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-violet-500"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="mt-3 font-semibold text-foreground">{title}</span>
              <span className="mt-1 flex-1 text-sm text-muted-foreground">{text}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-violet-600 dark:text-violet-400">
                Ir agora
                <TbArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Coleção */}
      <section aria-labelledby="colecao-premiacoes" className="space-y-4">
        <div>
          <h2 id="colecao-premiacoes" className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <TbGift aria-hidden="true" className="size-5 text-fuchsia-500" />
            Outras premiações
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Itens exclusivos da coleção UGC Creator Devs.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {collection.map(({ file, name }) => (
            <figure key={file} className="group overflow-hidden rounded-xl border border-border bg-card transition hover:-translate-y-1 hover:shadow-lg">
              <div className="overflow-hidden">
                <Image
                  src={`/premiacao/${file}.webp`}
                  alt={`${name} da coleção UGC Creator Devs`}
                  width={300}
                  height={300}
                  sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 220px"
                  className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
              <figcaption className="flex items-center justify-between px-3 py-2.5">
                <span className="text-sm font-semibold text-foreground">{name}</span>
                <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300">
                  Exclusivo
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ done, current }: { done: boolean; current: boolean }) {
  if (done)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
        <TbCircleCheck aria-hidden="true" className="size-3" />
        Conquistada
      </span>
    );
  if (current)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
        <TbTrendingUp aria-hidden="true" className="size-3" />
        Em andamento
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
      <TbLock aria-hidden="true" className="size-3" />
      Bloqueada
    </span>
  );
}
