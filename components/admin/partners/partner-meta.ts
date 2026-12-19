import type { PartnerType, PartnershipStatus } from '@/lib/api';

export const partnerTypeLabels: Record<PartnerType, string> = {
  creator: 'Criador UGC',
  brand: 'Marca / Empresa',
  agency: 'Agência',
  other: 'Outro',
};

export const statusMeta: Record<PartnershipStatus, { label: string; dot: string; badge: string }> = {
  new: {
    label: 'Nova',
    dot: 'bg-sky-500',
    badge: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  contacting: {
    label: 'Em contato',
    dot: 'bg-amber-500',
    badge: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  approved: {
    label: 'Aprovada',
    dot: 'bg-emerald-500',
    badge: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  rejected: {
    label: 'Recusada',
    dot: 'bg-zinc-400',
    badge: 'border-border bg-muted text-muted-foreground',
  },
};

export const statusOrder: PartnershipStatus[] = ['new', 'contacting', 'approved', 'rejected'];

export function formatDate(value: string, withTime = false) {
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  });
}
