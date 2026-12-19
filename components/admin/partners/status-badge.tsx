import type { PartnershipStatus } from '@/lib/api';
import { cn } from '@/lib/utils';
import { statusMeta } from './partner-meta';

export function PartnerStatusBadge({ status, className }: { status: PartnershipStatus; className?: string }) {
  const meta = statusMeta[status] ?? statusMeta.new;
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1.5 rounded-md border px-1.5 text-[11px] font-medium',
        meta.badge,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}
