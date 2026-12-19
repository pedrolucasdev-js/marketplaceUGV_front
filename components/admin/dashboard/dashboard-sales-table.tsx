'use client';

import React from 'react';
import Link from 'next/link';
import { TbShoppingBag, TbSearch, TbFilter, TbUsers, TbPackage, TbCircleCheck, TbPencil, TbCheck, TbCopy, TbLoader2 } from 'react-icons/tb';
import { Badge } from '@/components/ui/badge';
import { OrderItem, resolveFileUrl } from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { SensitiveValue } from '@/components/hide-values';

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
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <TbShoppingBag className="w-5 h-5 text-indigo-600" />
            <span>Extrato Detalhado de Vendas</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Lista de todos os pedidos realizados pelos clientes para os seus produtos.
          </p>
        </div>

        <Badge variant="secondary" className="font-semibold text-xs">
          {sales.length} {sales.length === 1 ? 'venda' : 'vendas'} listada(s)
        </Badge>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="p-4 rounded-xl bg-card border border-border shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Campo de Busca */}
        <div className="relative flex-1 min-w-[240px]">
          <TbSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por comprador, nome do item ou código TX..."
            value={salesSearch}
            onChange={(e) => setSalesSearch(e.target.value)}
            className="w-full bg-muted/50 border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filtro de Categoria */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TbFilter className="w-3.5 h-3.5 text-muted-foreground" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-muted/50 border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring cursor-pointer"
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
          <div className="flex items-center rounded-lg bg-muted border border-border p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilterPeriod('all')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === 'all'
                  ? 'bg-card text-indigo-700 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setFilterPeriod('today')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === 'today'
                  ? 'bg-card text-indigo-700 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setFilterPeriod('7days')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === '7days'
                  ? 'bg-card text-indigo-700 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              7 Dias
            </button>
            <button
              type="button"
              onClick={() => setFilterPeriod('30days')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === '30days'
                  ? 'bg-card text-indigo-700 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              30 Dias
            </button>
          </div>
        </div>
      </div>

      {/* Tabela de Vendas */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground flex items-center justify-center gap-2 text-xs">
            <TbLoader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Carregando vendas do vendedor...</span>
          </div>
        ) : sales.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-muted-foreground">
            <TbShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-1" />
            <p className="text-xs font-semibold text-foreground">
              {salesSearch.trim() || filterPeriod !== 'all' || filterCategory !== 'all'
                ? 'Nenhuma venda corresponde aos filtros selecionados.'
                : 'Nenhuma venda registrada ainda para a sua conta.'}
            </p>
            <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
              Assim que um comprador finalizar o carrinho com seus itens na loja, os detalhes aparecerão aqui instantaneamente.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground border-b border-border font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Item Vendido</th>
                  <th className="py-3 px-4">Comprador</th>
                  <th className="py-3 px-4">Qtd.</th>
                  <th className="py-3 px-4">Valor Bruto</th>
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
                  const status = sale.order?.status;
                  const statusLabel = status === 'refunded' ? 'Estornada' :
                    status === 'refund_pending' ? 'Estorno em processamento' :
                    status === 'payment_disputed' ? 'Pagamento contestado' : 'Concluída';
                  const completed = statusLabel === 'Concluída';
                  const lineBRL =
                    Number(sale.price_at_purchase ?? 0) *
                    (sale.quantity || 1);

                  return (
                    <tr key={sale.order_item_id} className="hover:bg-muted/70 transition-colors">
                      <td className="py-3 px-4 flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center p-1">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={product?.title || 'Produto'}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <TbPackage className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground block truncate max-w-xs">
                            {product?.title || `Item #${sale.product_id}`}
                          </span>
                          <span className="text-[10px] text-muted-foreground block font-mono">
                            ID #{sale.product_id} • {product?.asset_type || 'UGC'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted border border-border font-semibold text-foreground">
                          <TbUsers className="w-3 h-3 text-indigo-600" />
                          <span>@{buyerUsername}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 font-semibold text-amber-700">
                        {sale.quantity}x
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-foreground block">
                          <SensitiveValue>{formatBRL(lineBRL)}</SensitiveValue>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-muted-foreground space-y-0.5">
                        <span className="block text-[11px]">
                          {sale.created_at
                            ? new Date(sale.created_at).toLocaleDateString('pt-BR')
                            : 'Hoje'}
                        </span>
                        <div className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                          <span className="truncate max-w-[120px]">{txCode}</span>
                          <button
                            type="button"
                            onClick={() => onCopyTx(txCode)}
                            className="p-0.5 hover:text-foreground cursor-pointer"
                            title="Copiar TX"
                          >
                            {copiedTx === txCode ? (
                              <TbCheck className="w-2.5 h-2.5 text-emerald-600" />
                            ) : (
                              <TbCopy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${completed ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                          {completed && <TbCircleCheck className="w-3 h-3" />}
                          <span>{statusLabel}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/produtos?codigo=${sale.product_id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-primary text-indigo-700 hover:text-white border border-indigo-200 text-xs font-semibold transition-colors"
                          title="Alterar produto na tela de cadastro"
                        >
                          <TbPencil className="w-3 h-3" />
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

