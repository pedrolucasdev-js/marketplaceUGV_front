'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Preferência "ocultar valores" do vendedor, compartilhada entre o painel e a carteira.
 * Fica salva no navegador e é sincronizada entre componentes e abas abertas.
 */
const STORAGE_KEY = 'painel:ocultar-saldo';
const CHANGE_EVENT = 'hide-values-change';

export const HIDDEN_VALUE = 'R$ ••••';

function read() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useHiddenValues() {
  const hidden = useSyncExternalStore(subscribe, read, () => false);

  const toggle = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, read() ? '0' : '1');
    } catch {
      // Sem armazenamento: a preferência não é salva.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  /** Devolve o valor formatado ou a máscara, conforme a preferência. */
  const mask = useCallback((formatted: string) => (hidden ? HIDDEN_VALUE : formatted), [hidden]);

  return { hidden, toggle, mask };
}
