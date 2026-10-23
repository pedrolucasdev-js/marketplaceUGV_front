'use client';

import React, { useState } from 'react';
import { ArrowLeftRight, DollarSign, Calculator } from 'lucide-react';
import { useCurrency } from '@/context/currency-context';


interface CurrencySwitcherProps {
  className?: string;
  showModalTrigger?: boolean;
  onOpenConverter?: () => void;
}

export function CurrencySwitcher({
  className = '',
  showModalTrigger = true,
  onOpenConverter,
}: CurrencySwitcherProps) {
  const { currency, setCurrency } = useCurrency();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenConverter = () => {
    if (onOpenConverter) {
      onOpenConverter();
    } else {
      setIsModalOpen(true);
    }
  };

  return (
    <>
      <div className={`flex items-center gap-1.5 ${className}`}>
        {/* Toggle Pill: R$ BRL vs $ USD */}
        <div className="flex items-center bg-[#f2f4f5] dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-0.5 rounded-xl shadow-2xs">
          <button
            type="button"
            onClick={() => setCurrency('BRL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${currency === 'BRL'
              ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            title="Mudar moeda para Real Brasileiro (R$)"
          >
            <span>R$</span>
            <span className="text-[11px] font-semibold">BRL</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${currency === 'USD'
              ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            title="Mudar moeda para Dólar Americano ($ USD)"
          >
            <span>$</span>
            <span className="text-[11px] font-semibold">USD</span>
          </button>
        </div>



      </div>

    </>
  );
}
