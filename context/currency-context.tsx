'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  SupportedCurrency,
  USD_TO_BRL_RATE,
  BRL_TO_USD_RATE,
  usdToBRL,
  brlToUSD,
  formatBRL,
  formatUSD,
  formatPriceByCurrency,
  formatPriceDualCurrency,
} from '@/lib/currency';

interface CurrencyContextValue {
  currency: SupportedCurrency;
  setCurrency: (c: SupportedCurrency) => void;
  toggleCurrency: () => void;
  exchangeRateUsdToBrl: number;
  formatPrice: (amountInBRL: number | string) => string;
  formatDual: (amountInBRL: number | string) => {
    primary: string;
    secondary: string;
    rawPrimary: number;
    rawSecondary: number;
    activeCurrency: SupportedCurrency;
  };
  usdToBRL: (usd: number | string) => number;
  brlToUSD: (brl: number | string) => number;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

const STORAGE_KEY = 'ugc_preferred_currency';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<SupportedCurrency>(() => {
    if (typeof window === 'undefined') return 'BRL';
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'USD' || saved === 'BRL') {
        return saved;
      }
    } catch {}
    return 'BRL';
  });
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    setIsInitialized(true);
  }, []);

  const setCurrency = useCallback((newCurrency: SupportedCurrency) => {
    setCurrencyState(newCurrency);
    try {
      localStorage.setItem(STORAGE_KEY, newCurrency);
    } catch {}
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrencyState((prev) => {
      const next = prev === 'BRL' ? 'USD' : 'BRL';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const formatPrice = useCallback(
    (amountInBRL: number | string) => {
      return formatPriceByCurrency(amountInBRL, currency);
    },
    [currency]
  );

  const formatDual = useCallback(
    (amountInBRL: number | string) => {
      return formatPriceDualCurrency(amountInBRL, currency);
    },
    [currency]
  );

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      toggleCurrency,
      exchangeRateUsdToBrl: USD_TO_BRL_RATE,
      formatPrice,
      formatDual,
      usdToBRL,
      brlToUSD,
    }),
    [currency, setCurrency, toggleCurrency, formatPrice, formatDual]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext);
  if (!context) {
    // Fallback gracioso caso chamado fora do provider
    return {
      currency: 'BRL',
      setCurrency: () => {},
      toggleCurrency: () => {},
      exchangeRateUsdToBrl: USD_TO_BRL_RATE,
      formatPrice: (amount) => formatBRL(amount),
      formatDual: (amount) => formatPriceDualCurrency(amount, 'BRL'),
      usdToBRL,
      brlToUSD,
    };
  }
  return context;
}
