'use client';

import type { ReactNode } from 'react';
import { HIDDEN_VALUE, useHiddenValues } from '@/lib/hide-values';

interface SensitiveValueProps {
  /** Valor já formatado (ex.: formatBRL(total)). */
  children: ReactNode;
  /** Texto exibido no lugar do valor quando a ocultação está ativa. */
  placeholder?: string;
  className?: string;
}

/** Exibe um valor financeiro ou a máscara, conforme a preferência global "ocultar valores". */
export function SensitiveValue({ children, placeholder = HIDDEN_VALUE, className }: SensitiveValueProps) {
  const { hidden } = useHiddenValues();
  if (!hidden) return <>{children}</>;
  return (
    <span className={className} aria-label="Valor oculto" title="Valor oculto">
      {placeholder}
    </span>
  );
}
