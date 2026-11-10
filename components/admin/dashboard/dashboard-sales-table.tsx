'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Search,
  Filter,
  Users,
  Package,
  CheckCircle2,
  Edit3,
  Check,
  Copy,
  Loader2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { OrderItem, resolveFileUrl } from '@/lib/api';
import { formatBRL } from '@/lib/currency';

interface DashboardSalesTableProps {
  sales: OrderItem[];
  isLoading: boolean;
  salesSearch: string;
  setSalesSearch: (val: string) => void;
  filterCategory: string;
  setFilterCategory: (val: string) => void;
  filterPeriod: 'all' | 'today' | '7days' | '30days';
  setFilterPeriod: (val: 'all' | 'today' | '7days' | '30days') => void;
  copiedTx: string | null;
  onCopyTx: (tx: string) => void;
}

export function DashboardSalesTable({
  sales,
  isLoading,
  salesSearch,
  setSalesSearch,
  filterCategory,
  setFilterCategory,
  filterPeriod,
  setFilterPeriod,
  copiedTx,
  onCopyTx,
}: DashboardSalesTableProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            <span>Extrato Detalhado de Vendas</span>
          </h2>
          <p className="text-xs text-slate-500">
            Lista de todos os pedidos realizados pelos clientes para os seus produtos.
          </p>
        </div>

        <Badge variant="secondary" className="font-bold text-xs">
          {sales.length} {sales.length === 1 ? 'venda' : 'vendas'} listada(s)
        </Badge>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Campo de Busca */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por comprador, nome do item ou código TX..."
            value={salesSearch}
            onChange={(e) => setSalesSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filtro de Categoria */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-600 cursor-pointer"
            >
              <option value="all">Todas Categorias</option>
              <option value="hat">Chapéus & Cabelos</option>
              <option value="shirt">Camisas</option>
              <option value="pants">Calças</option>
              <option value="accessory">Acessórios</option>
              <option value="gear">Equipamentos</option>
              <option value="other">Outros 3D</option>
            </select>
          </div>

          {/* Filtro de Período */}
          <div className="flex items-center rounded-xl bg-slate-100 border border-slate-200 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilterPeriod('all')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === 'all'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setFilterPeriod('today')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === 'today'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setFilterPeriod('7days')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === '7days'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              7 Dias
            </button>
            <button
              type="button"
              onClick={() => setFilterPeriod('30days')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === '30days'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              30 Dias
            </button>
          </div>
        </div>
      </div>

      {/* Tabela de Vendas */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Carregando vendas do vendedor...</span>
          </div>
        ) : sales.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-slate-500">
            <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-1" />
            <p className="text-xs font-bold text-slate-700">
              {salesSearch.trim() || filterPeriod !== 'all' || filterCategory !== 'all'
                ? 'Nenhuma venda corresponde aos filtros selecionados.'
                : 'Nenhuma venda registrada ainda para a sua conta.'}
            </p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Assim que um comprador finalizar o carrinho com seus itens na loja, os detalhes aparecerão aqui instantaneamente.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase tracking-wider font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Item Vendido</th>
                  <th className="py-3 px-4">Comprador</th>
                  <th className="py-3 px-4">Qtd.</th>
                  <th className="py-3 px-4">Valor Bruto</th>
                  <th className="py-3 px-4">Seu Repasse (97,5%)</th>
                  <th className="py-3 px-4">Data / Transação</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => {
                  const product = sale.product;
                  const thumb = product
                    ? resolveFileUrl(
                        product.image_front_url || product.thumbnail_url || ''
                      )
                    : null;
                  const buyerUsername = sale.order?.buyer?.username || 'Cliente Mercado';
                  const txCode = sale.order?.transaction_code || `TX-#${sale.order_id}`;
                  const lineBRL =
                    Number(sale.price_at_purchase || product?.price || 0) *
                    (sale.quantity || 1);
                  const lineFee =
                    sale.platform_fee !== undefined && sale.platform_fee !== null
                      ? Number(sale.platform_fee)
                      : Math.round(lineBRL * 0.025 * 100) / 100;
                  const lineNet =
                    sale.seller_amount !== undefined && sale.seller_amount !== null
                      ? Number(sale.seller_amount)
                      : lineBRL - lineFee;

                  return (
                    <tr key={sale.order_item_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={product?.title || 'Produto'}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 block truncate max-w-xs">
                            {product?.title || `Item #${sale.product_id}`}
                          </span>
                          <span className="text-[10px] text-slate-500 block font-mono">
                            ID #{sale.product_id} • {product?.asset_type || 'UGC'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold text-slate-800">
                          <Users className="w-3 h-3 text-indigo-600" />
                          <span>@{buyerUsername}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 font-black text-amber-700">
                        {sale.quantity}x
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800 block">
                          {formatBRL(lineBRL)}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-bold text-emerald-600">
                        <span className="block text-xs font-black">{formatBRL(lineNet)}</span>
                        <span className="text-[10px] text-emerald-700 font-medium">97,5% repasse</span>
                      </td>

                      <td className="py-3 px-4 text-slate-600 space-y-0.5">
                        <span className="block text-[11px]">
                          {sale.created_at
                            ? new Date(sale.created_at).toLocaleDateString('pt-BR')
                            : 'Hoje'}
                        </span>
                        <div className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <span className="truncate max-w-[120px]">{txCode}</span>
                          <button
                            type="button"
                            onClick={() => onCopyTx(txCode)}
                            className="p-0.5 hover:text-slate-800 cursor-pointer"
                            title="Copiar TX"
                          >
                            {copiedTx === txCode ? (
                              <Check className="w-2.5 h-2.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Concluída</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/produtos?codigo=${sale.product_id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-xs font-semibold transition-colors"
                          title="Alterar produto na tela de cadastro"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Alterar</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

