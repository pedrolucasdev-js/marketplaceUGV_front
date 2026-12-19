'use client';

import { useCallback } from 'react';
import { formatBRL } from '@/lib/currency';
import { useHiddenValues } from '@/lib/hide-values';

/**
 * Formatador de moeda que respeita a preferência global "ocultar valores".
 * Use em vez de formatBRL nos valores financeiros sensíveis (faturamento, saldo, repasses).
 */
export function useSensitiveMoney() {
  const { mask } = useHiddenValues();
  return useCallback((value: number | null | undefined) => mask(formatBRL(value ?? 0)), [mask]);
}
