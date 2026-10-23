'use client';

import React, { useState, useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Calendar,
  Package,
  Layers,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';

interface SellerSalesChartsProps {
  sales: any[];
  bestSellers: any[];
}

const CATEGORY_COLORS = [
  '#4f46e5', // indigo-600
  '#06b6d4', // cyan-500
  '#10b981', // emerald-500
  '#f59e0b', // amber-500
  '#ec4899', // pink-500
  '#8b5cf6', // purple-500
  '#64748b', // slate-500
];

const chartConfig = {
  revenue: {
    label: 'Receita (R$)',
    color: '#4f46e5',
  },
  robux: {
    label: 'Robux (R$)',
    color: '#06b6d4',
  },
  quantity: {
    label: 'Qtd. Vendida',
    color: '#10b981',
  },
} satisfies ChartConfig;

export function SellerSalesCharts({ sales, bestSellers }: SellerSalesChartsProps) {
  const [metricTab, setMetricTab] = useState<'revenue' | 'quantity'>('revenue');

  // Dados agrupados por dia para o gráfico temporal
  const timelineData = useMemo(() => {
    if (!sales || sales.length === 0) {
      // Mock dinâmico de últimos 7 dias se ainda não houver histórico para mostrar gráfico elegante
      const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
      return days.map((d) => ({
        date: d,
        revenue: 0,
        robux: 0,
        quantity: 0,
        orders: 0,
      }));
    }

    const map = new Map<string, { date: string; revenue: number; robux: number; quantity: number }>();

    for (const sale of sales) {
      const d = sale.created_at ? new Date(sale.created_at) : new Date();
      const formatted = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const qty = Number(sale.quantity || 1);
      const price = Number(sale.price_at_purchase || sale.robux_at_purchase || sale.product?.price || 0);
      const rev = price * qty;
      const rbx = brlToRobux(rev);

      const existing = map.get(formatted) || { date: formatted, revenue: 0, robux: 0, quantity: 0 };
      existing.revenue += rev;
      existing.robux += rbx;
      existing.quantity += qty;
      map.set(formatted, existing);
    }

    const list = Array.from(map.values());
    return list.length > 0 ? list : [{ date: 'Hoje', revenue: 0, robux: 0, quantity: 0 }];
  }, [sales]);

  // Dados agrupados por categoria
  const categoryData = useMemo(() => {
    const map = new Map<string, { name: string; count: number; value: number }>();

    for (const sale of sales) {
      const cat = sale.product?.asset_type || 'Acessórios';
      const qty = Number(sale.quantity || 1);
      const rev = Number(sale.price_at_purchase || sale.product?.price || 0) * qty;

      const existing = map.get(cat) || { name: cat, count: 0, value: 0 };
      existing.count += qty;
      existing.value += rev;
      map.set(cat, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [sales]);

  // Top 5 produtos para gráfico de barras
  const topProductsChartData = useMemo(() => {
    if (!Array.isArray(bestSellers)) return [];
    return bestSellers.slice(0, 5).map((p: any) => {
      const rawTitle = p?.title || p?.product?.title || p?.name || p?.product?.name;
      const title = rawTitle ? String(rawTitle) : `Item #${p?.productId || ''}`;
      const qty = Number(p?.totalQuantity ?? p?.totalQty ?? 0);
      const rev = Number(p?.totalRevenue ?? p?.totalGross ?? 0);
      const rbx = Number(p?.totalRobux ?? 0);
      const pct = Number(p?.percentage ?? 0);

      return {
        name: title.length > 18 ? title.substring(0, 18) + '...' : title,
        fullName: title,
        quantity: qty,
        revenue: rev,
        robux: rbx,
        percentage: pct,
      };
    });
  }, [bestSellers]);

  const totalRevenue = useMemo(() => {
    return timelineData.reduce((acc, curr) => acc + curr.revenue, 0);
  }, [timelineData]);

  const totalQuantity = useMemo(() => {
    return timelineData.reduce((acc, curr) => acc + curr.quantity, 0);
  }, [timelineData]);

  return (
    <div className="space-y-6">
      {/* 1. GRÁFICO PRINCIPAL DE RECEITA / VOLUME TEMPORAL */}
      <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                <TrendingUp className="w-4 h-4" />
              </span>
              <CardTitle className="text-base font-bold text-slate-900">
                Evolução Temporal de Vendas
              </CardTitle>
            </div>
            <CardDescription className="text-slate-500 mt-1">
              Desempenho diário de faturamento e quantidade de itens entregues no marketplace.
            </CardDescription>
          </div>

          {/* Seletor de Métrica */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              onClick={() => setMetricTab('revenue')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                metricTab === 'revenue'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Faturamento (R$)
            </button>
            <button
              onClick={() => setMetricTab('quantity')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                metricTab === 'quantity'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Qtd. Unidades
            </button>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={timelineData}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="quantityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val) =>
                    metricTab === 'revenue' ? `R$ ${val}` : `${val} un.`
                  }
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs space-y-1">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                            Data: {data.date}
                          </p>
                          <div className="pt-1 space-y-1 border-t border-slate-100">
                            <p className="text-emerald-600 font-extrabold text-sm">
                              {formatBRL(data.revenue)}
                            </p>
                            <p className="text-indigo-600 font-medium">
                              ≈ {formatRobux(data.robux)} Robux
                            </p>
                            <p className="text-slate-500 text-[11px]">
                              {data.quantity} unidades vendidas
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={metricTab === 'revenue' ? 'revenue' : 'quantity'}
                  stroke={metricTab === 'revenue' ? '#4f46e5' : '#10b981'}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill={metricTab === 'revenue' ? 'url(#revenueGradient)' : 'url(#quantityGradient)'}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 mt-2 border-t border-slate-100 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              <span>Total no período: <strong className="text-slate-800">{formatBRL(totalRevenue)}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Volume faturado: <strong className="text-slate-800">{totalQuantity} un.</strong></span>
            </span>
            <span className="text-[11px] text-slate-400">
              * Atualizado em tempo real com o banco de dados
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 2. LINHA DE GRÁFICOS: PRODUTOS MAIS VENDIDOS & DISTRIBUIÇÃO POR CATEGORIA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Barras: Top Produtos Mais Vendidos */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
                <BarChart3 className="w-4 h-4" />
              </span>
              <div>
                <CardTitle className="text-base font-bold text-slate-900">
                  Ranking dos Mais Vendidos
                </CardTitle>
                <CardDescription className="text-slate-500 text-xs">
                  Quantidade de unidades compradas pelos jogadores Roblox.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            {topProductsChartData.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                <Package className="w-8 h-8 opacity-40 text-slate-400" />
                <p>Nenhum produto vendido até o momento.</p>
              </div>
            ) : (
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topProductsChartData}
                    layout="vertical"
                    margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={90}
                      tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs space-y-1">
                              <p className="font-bold text-slate-900">{data.fullName}</p>
                              <p className="text-amber-600 font-bold">
                                {data.quantity} unidades compradas
                              </p>
                              <p className="text-emerald-600 font-extrabold">
                                Receita: {formatBRL(data.revenue)}
                              </p>
                              <p className="text-indigo-600 text-[11px]">
                                ≈ {formatRobux(data.robux)} Robux
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="quantity"
                      fill="#4f46e5"
                      radius={[0, 8, 8, 0]}
                    >
                      {topProductsChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={index === 0 ? '#4f46e5' : index === 1 ? '#6366f1' : '#818cf8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfico Donut / Pizza: Participação por Tipo de Item */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardHeader className="pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
                <PieChartIcon className="w-4 h-4" />
              </span>
              <div>
                <CardTitle className="text-base font-bold text-slate-900">
                  Vendas por Categoria UGC
                </CardTitle>
                <CardDescription className="text-slate-500 text-xs">
                  Distribuição do faturamento por tipo de item 3D Roblox.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            {categoryData.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                <Layers className="w-8 h-8 opacity-40 text-slate-400" />
                <p>Nenhuma venda registrada por categoria ainda.</p>
              </div>
            ) : (
              <div className="h-[240px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg text-xs space-y-0.5">
                              <p className="font-bold text-slate-900 capitalize">{data.name}</p>
                              <p className="text-emerald-600 font-bold">{formatBRL(data.value)}</p>
                              <p className="text-slate-500 text-[11px]">{data.count} itens vendidos</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={`cat-${index}`}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                {/* Legenda Lateral */}
                <div className="flex flex-col gap-2 min-w-[130px] pr-2">
                  {categoryData.slice(0, 4).map((cat, idx) => (
                    <div key={cat.name} className="flex items-center gap-2 text-xs">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                      />
                      <span className="text-slate-700 capitalize truncate font-medium">{cat.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
