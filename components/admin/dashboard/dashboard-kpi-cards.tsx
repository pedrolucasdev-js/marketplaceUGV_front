'use client';

import { AdminStats } from '@/components/admin/admin-page';
import { formatBRL } from '@/lib/currency';
import { SensitiveValue } from '@/components/hide-values';

interface DashboardKpiCardsProps {
  salesStats: {
    totalOrders: number;
    totalBRLEarned: number;
    totalItemsSold: number;
    averageTicket: number;
  };
}

export function DashboardKpiCards({ salesStats }: DashboardKpiCardsProps) {
  return (
    <AdminStats
      items={[
        { label: 'Vendas concluídas', value: salesStats.totalOrders, dot: 'bg-sky-500' },
        { label: 'Itens faturados', value: salesStats.totalItemsSold },
        { label: 'Faturamento bruto', value: <SensitiveValue>{formatBRL(salesStats.totalBRLEarned)}</SensitiveValue>, dot: 'bg-emerald-500' },
        { label: 'Ticket médio', value: <SensitiveValue>{formatBRL(salesStats.averageTicket)}</SensitiveValue>, hint: 'Valor bruto por pedido' },
      ]}
    />
  );
}
