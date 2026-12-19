'use client';

import { HideValuesToggle } from '@/components/hide-values';

/** Atalho na sidebar para ocultar os valores financeiros de todas as telas do painel. */
export function SidebarHideValues() {
  return (
    <div className="pt-2">
      <HideValuesToggle />
    </div>
  );
}
