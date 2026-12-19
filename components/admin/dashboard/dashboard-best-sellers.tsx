'use client';

import Link from 'next/link';
import { TbFlame, TbRefresh, TbPlus, TbPackage, TbPencil, TbArrowRight } from 'react-icons/tb';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatBRL } from '@/lib/currency';
import { resolveFileUrl } from '@/lib/api';
import { BestSellerProduct } from './types';
import { SensitiveValue } from '@/components/hide-values';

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
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <TbFlame className="w-5 h-5 text-amber-500" />
            <span>Quais Produtos Venderam Mais (Ranking de Sucesso)</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            Classificação dos itens do seu estoque com maior aceitação e volume de compras pelos clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 rounded-lg border border-border bg-card text-foreground hover:bg-muted/50 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          title="Atualizar dados"
        >
          <TbRefresh className="w-3.5 h-3.5 text-indigo-600" />
          <span>Sincronizar</span>
        </button>
      </div>

      {bestSellingProducts.length === 0 ? (
        <Card className="border-border shadow-xs bg-card text-center p-8 space-y-3">
          <div className="w-14 h-14 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
            <TbFlame className="w-7 h-7" />
          </div>
          <h3 className="text-base font-semibold text-foreground">Nenhuma venda registrada ainda</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Assim que seus produtos receberem pedidos no marketplace, o ranking dos mais vendidos aparecerá aqui
            automaticamente ordenado pelo total de unidades compradas.
          </p>
          <Link
            href="/admin/produtos"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold transition-all shadow-xs"
          >
            <TbPlus className="w-4 h-4" />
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
              ? 'bg-slate-200 text-foreground border-border'
              : isTop3
              ? 'bg-orange-100 text-orange-800 border-orange-300'
              : 'bg-muted text-foreground border-border';

            return (
              <Card
                key={item.productId}
                className={`border transition-all flex flex-col justify-between ${
                  isTop1
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-border bg-card hover:border-border shadow-xs'
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeBg}`}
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
                    <div className="w-16 h-16 rounded-lg bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center p-1">
                      {item.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveFileUrl(item.thumbnailUrl)}
                          alt={item.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <TbPackage className="w-6 h-6 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4
                        className="font-semibold text-sm text-foreground truncate block"
                        title={item.title}
                      >
                        {item.title}
                      </h4>
                      <span className="text-[10px] text-muted-foreground block font-mono mt-0.5">
                        ID #{item.productId}
                      </span>
                      <span className="text-xs font-semibold text-indigo-600 block mt-1">
                        {formatBRL(item.price)} cada
                      </span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-3">
                  {/* Estatísticas de Venda do Item */}
                  <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-muted/50 border border-border text-xs">
                    <div>
                      <span className="text-[10px] text-muted-foreground block uppercase font-semibold">
                        Total Comprado
                      </span>
                      <div className="text-base font-semibold text-amber-600 flex items-center gap-1">
                        <span>{item.totalQuantity}x</span>
                        <span className="text-[10px] font-normal text-muted-foreground">unid.</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] text-muted-foreground block uppercase font-semibold">
                        Receita Gerada
                      </span>
                      <div className="text-base font-semibold text-emerald-600 truncate">
                        <SensitiveValue>{formatBRL(item.totalRevenue)}</SensitiveValue>
                      </div>
                    </div>
                  </div>

                  {/* Botão de Alteração Direta na Tela de Cadastro de Produtos */}
                  <Link
                    href={`/admin/produtos?codigo=${item.productId}`}
                    className="w-full py-2 px-3 rounded-lg bg-indigo-50 hover:bg-primary text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    title="Alterar este produto na tela de cadastro"
                  >
                    <TbPencil className="w-3.5 h-3.5" />
                    <span>Alterar na Tela de Cadastro</span>
                    <TbArrowRight className="w-3 h-3 ml-auto opacity-70" />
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

