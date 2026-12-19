'use client';

import { TbEye, TbEyeOff } from 'react-icons/tb';
import { useHiddenValues } from '@/lib/hide-values';
import { cn } from '@/lib/utils';

interface HideValuesToggleProps {
  className?: string;
}

/** Interruptor que oculta ou mostra todos os valores financeiros do painel de uma vez. */
export function HideValuesToggle({ className }: HideValuesToggleProps) {
  const { hidden, toggle } = useHiddenValues();
  const Icon = hidden ? TbEyeOff : TbEye;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={hidden}
      onClick={toggle}
      title={hidden ? 'Mostrar valores' : 'Ocultar valores'}
      className={cn(
        'flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[13px] text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
      <span className="flex-1">Ocultar valores</span>
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors',
          hidden ? 'bg-primary' : 'bg-sidebar-border',
        )}
      >
        <span
          className={cn(
            'size-3 rounded-full bg-white shadow-xs transition-transform',
            hidden ? 'translate-x-3.5' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  );
}
