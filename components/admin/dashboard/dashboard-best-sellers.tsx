'use client';

import React from 'react';
import Link from 'next/link';
import {
  Flame,
  RefreshCw,
  Plus,
  Package,
  Edit3,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatBRL } from '@/lib/currency';
import { resolveFileUrl } from '@/lib/api';
import { BestSellerProduct } from './types';

interface DashboardBestSellersProps {
  bestSellingProducts: BestSellerProduct[];
  onRefresh: () => void;
}

export function DashboardBestSellers({
  bestSellingProducts,
  onRefresh,
}: DashboardBestSellersProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" />
            <span>Quais Produtos Venderam Mais (Ranking de Sucesso)</span>
          </h2>
          <p className="text-xs text-slate-500">
            Classificação dos itens do seu estoque com maior aceitação e volume de compras pelos clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          title="Atualizar dados"
        >
          <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
          <span>Sincronizar</span>
        </button>
      </div>

      {bestSellingProducts.length === 0 ? (
        <Card className="border-slate-200 shadow-xs bg-white text-center p-8 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
            <Flame className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Nenhuma venda registrada ainda</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Assim que seus produtos receberem pedidos no marketplace, o ranking dos mais vendidos aparecerá aqui
            automaticamente ordenado pelo total de unidades compradas.
          </p>
          <Link
            href="/admin/produtos"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Novo Produto</span>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bestSellingProducts.map((item, index) => {
            const isTop1 = index === 0;
            const isTop2 = index === 1;
            const isTop3 = index === 2;

            const badgeBg = isTop1
              ? 'bg-amber-100 text-amber-800 border-amber-300'
              : isTop2
              ? 'bg-slate-200 text-slate-800 border-slate-300'
              : isTop3
              ? 'bg-orange-100 text-orange-800 border-orange-300'
              : 'bg-slate-100 text-slate-700 border-slate-200';

            return (
              <Card
                key={item.productId}
                className={`border transition-all flex flex-col justify-between ${
                  isTop1
                    ? 'border-amber-300 bg-gradient-to-b from-amber-50/50 to-white shadow-md'
                    : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black border ${badgeBg}`}
                    >
                      {isTop1 ? (
                        <>
                          <span>🏆</span>
                          <span>1º Lugar • Mais Vendido</span>
                        </>
                      ) : isTop2 ? (
                        <>
                          <span>🥈</span>
                          <span>2º Lugar</span>
                        </>
                      ) : isTop3 ? (
                        <>
                          <span>🥉</span>
                          <span>3º Lugar</span>
                        </>
                      ) : (
                        <span>#{index + 1} no Ranking</span>
                      )}
                    </span>

                    <Badge variant="secondary" className="capitalize text-[11px]">
                      {item.assetType}
                    </Badge>
                  </div>

                  {/* Imagem & Informações do Produto */}
                  <div className="flex items-center gap-3.5 pt-3">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                      {item.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveFileUrl(item.thumbnailUrl)}
                          alt={item.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package className="w-6 h-6 text-slate-400" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4
                        className="font-bold text-sm text-slate-900 truncate block"
                        title={item.title}
                      >
                        {item.title}
                      </h4>
                      <span className="text-[10px] text-slate-500 block font-mono mt-0.5">
                        ID #{item.productId}
                      </span>
                      <span className="text-xs font-bold text-indigo-600 block mt-1">
                        {formatBRL(item.price)} cada
                      </span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-3">
                  {/* Estatísticas de Venda do Item */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">
                        Total Comprado
                      </span>
                      <div className="text-base font-black text-amber-600 flex items-center gap-1">
                        <span>{item.totalQuantity}x</span>
                        <span className="text-[10px] font-normal text-slate-500">unid.</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">
                        Receita Gerada
                      </span>
                      <div className="text-base font-black text-emerald-600 truncate">
                        {formatBRL(item.totalRevenue)}
                      </div>
                    </div>
                  </div>

                  {/* Botão de Alteração Direta na Tela de Cadastro de Produtos */}
                  <Link
                    href={`/admin/produtos?codigo=${item.productId}`}
                    className="w-full py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    title="Alterar este produto na tela de cadastro"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Alterar na Tela de Cadastro</span>
                    <ArrowRight className="w-3 h-3 ml-auto opacity-70" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

