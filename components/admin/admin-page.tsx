import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Estrutura padrão das telas admin (mesmo layout da tela de Parceiros). */
export function AdminPage({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn('mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8', className)}>{children}</main>;
}

export function AdminPageHeader({
  title,
  description,
  eyebrow = 'Administração',
  badge,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
      <div>
        <p className="text-xs text-muted-foreground">{eyebrow}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1 max-w-xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function MasterBadge() {
  return (
    <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
      Master
    </span>
  );
}

export type AdminStat = { label: ReactNode; value: ReactNode; dot?: string; hint?: ReactNode };

/** Faixa de indicadores com divisórias finas. */
export function AdminStats({ items, className }: { items: AdminStat[]; className?: string }) {
  const cols: Record<number, string> = {
    1: 'sm:grid-cols-1',
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-3',
    4: 'sm:grid-cols-4',
    5: 'sm:grid-cols-5',
    6: 'sm:grid-cols-3 lg:grid-cols-6',
  };
  return (
    <dl className={cn('grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border', cols[items.length] ?? 'sm:grid-cols-4', className)}>
      {items.map((item, i) => (
        <div key={i} className="bg-card px-4 py-3">
          <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {item.dot && <span aria-hidden="true" className={cn('size-1.5 rounded-full', item.dot)} />}
            {item.label}
          </dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums text-card-foreground">{item.value}</dd>
          {item.hint && <p className="mt-0.5 text-xs text-muted-foreground">{item.hint}</p>}
        </div>
      ))}
    </dl>
  );
}

/** Botões no padrão da tela de Parceiros. */
export const adminButton = {
  secondary:
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted disabled:opacity-60',
  primary:
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-foreground shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60',
};

export const adminControl =
  'h-8 rounded-lg border border-input bg-background px-2.5 text-[13px] text-foreground shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30';
