'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Receipt,
  ShoppingCart,
  Heart,
  Search,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  ShieldAlert,
  Boxes,
  Package,
  Download,
  FileCode2,
  Sparkles,
  Loader2,
  RefreshCw,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  RobuxIcon,
  RobloxAvatarPlaceholder,
} from '../produtos_view/page';
import {
  Order,
  OrderItem,
  getMyOrders,
  resolveFileUrl,
  getDownload3DUrl,
} from '@/lib/api';

export default function PedidosPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const res = await getMyOrders();
        if (res.data && res.data.length > 0) {
          setOrders(res.data);
          return;
        }
      }

      // Fallback para localStorage
      const saved = localStorage.getItem('ugc_user_orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        setOrders(
          parsed.map((p: any) => ({
            order_id: p.order_id || p.id || 0,
            transaction_code: p.transaction_code || p.transactionId || 'TX-LOCAL',
            created_at: p.created_at || p.date || new Date().toISOString(),
            status: p.status || 'Compra Concluída',
            total_robux: p.total_robux || p.totalRobux || 0,
            total_price: p.total_price || p.totalBRL || 0,
            currency: 'BRL',
            buyer_id: user?.user_id || 0,
            items: p.items
              ? p.items.map((i: any) => ({
                  order_item_id: i.order_item_id || Math.random(),
                  order_id: p.order_id || 0,
                  product_id: i.product?.item_id || 0,
                  seller_id: i.seller_id || 0,
                  quantity: i.quantity || 1,
                  price_at_purchase: i.price_at_purchase || i.product?.price || 0,
                  robux_at_purchase: i.robux_at_purchase || i.product?.price || 0,
                  product: i.product,
                  seller: i.seller,
                }))
              : [],
          }))
        );
      } else {
        setOrders([]);
      }
    } catch {
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20">
      {/* Header Estilo Mercado Roblox */}
      <header className="w-full bg-white border-b border-zinc-200 sticky top-0 z-40 px-4 sm:px-8 py-3">
        <div className="max-w-[1500px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/client/home"
              className="text-2xl sm:text-3xl font-extrabold text-[#191919] tracking-tight hover:opacity-80 transition-opacity"
            >
              Mercado
            </Link>
            <span className="text-zinc-300 font-light hidden sm:inline">|</span>
            <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm sm:text-base">
              <Receipt className="w-4 h-4" />
              <span>Meus Pedidos ({orders.length})</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xl">
            {/* Favoritos */}
            <Link
              href="/client/favoritos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meus Favoritos"
            >
              <Heart className="w-5 h-5" />
            </Link>

            {/* Carrinho */}
            <Link
              href="/client/carrinho"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meu Carrinho"
            >
              <ShoppingCart className="w-5 h-5" />
            </Link>

            {/* Painel se for criador */}
            {isCreatorOrAdmin && (
              <Link
                href="/admin/dashboard"
                className="hidden md:flex h-9 px-3 rounded-lg border border-zinc-300 hover:border-zinc-400 bg-white text-zinc-800 text-xs font-bold items-center gap-1.5 transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                <span>Painel</span>
              </Link>
            )}

            {/* Perfil */}
            {isAuthenticated && user && (
              <Link
                href="/client/perfil"
                className="w-8 h-8 rounded-full bg-zinc-200 text-zinc-700 font-bold text-xs flex items-center justify-center overflow-hidden border border-zinc-300"
                title="Meu Perfil"
              >
                {user.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  <span>{user.username[0]?.toUpperCase()}</span>
                )}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
          <Link
            href="/client/home"
            className="text-xs text-zinc-500 hover:text-zinc-800 flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Catálogo do Mercado</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-500 font-medium hidden sm:inline">
              Compras salvas no Banco de Dados & Downloads 3D
            </span>
            <button
              onClick={loadOrders}
              className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
              title="Atualizar lista de pedidos"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {!isAuthenticated && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
            <span>Você está visualizando apenas pedidos locais. Faça login para acessar seus pedidos sincronizados na sua conta.</span>
            <Link
              href="/auth/login"
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-500 transition-colors shrink-0"
            >
              Fazer Login
            </Link>
          </div>
        )}

        {isLoading ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-zinc-500 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <span className="text-xs font-medium">Carregando seus pedidos do banco de dados...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-indigo-50 text-indigo-500 flex items-center justify-center shadow-inner">
              <Package className="w-10 h-10" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-[#191919]">
                Você ainda não realizou nenhum pedido
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Nenhum item foi adquirido ainda. Escolha seus modelos 3D e acessórios Roblox favoritos
                no catálogo, adicione ao carrinho e finalize para que os arquivos 3D (.rbxm) fiquem disponíveis para download aqui.
              </p>
            </div>
            <Link
              href="/client/home"
              className="h-10 px-6 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center gap-2"
            >
              <span>Explorar Mercado UGC</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const items = order.items || [];
              const totalItemsCount = items.reduce((acc, it) => acc + (it.quantity || 1), 0);

              return (
                <div
                  key={order.order_id || order.transaction_code}
                  className="rounded-2xl border border-zinc-200 bg-[#fafafa] p-5 space-y-4 hover:border-zinc-300 transition-colors shadow-xs"
                >
                  {/* Linha de Topo do Pedido */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200/80">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-[#191919] font-mono">
                        Pedido #{order.order_id}
                      </span>
                      <span className="text-xs text-zinc-500">
                        • {new Date(order.created_at).toLocaleDateString('pt-BR')} às{' '}
                        {new Date(order.created_at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{order.status || 'Compra Concluída'}</span>
                      </span>

                      <button
                        onClick={() => handleCopy(order.transaction_code)}
                        className="text-xs font-mono text-zinc-500 hover:text-zinc-800 flex items-center gap-1 p-1 rounded hover:bg-zinc-200/60 transition-colors cursor-pointer"
                        title="Copiar código de transação"
                      >
                        <span>TX: {order.transaction_code}</span>
                        {copiedId === order.transaction_code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Itens do Pedido com Download de 3D */}
                  <div className="space-y-2.5">
                    {items.map((item) => {
                      const product = item.product;
                      if (!product) return null;

                      const imageSrc = resolveFileUrl(
                        product.image_front_url || product.thumbnail_url
                      );
                      const has3D = Boolean(product.model_3d_url);
                      const sellerName =
                        item.seller?.username ||
                        product.creator?.username ||
                        'Vendedor UGC';

                      return (
                        <div
                          key={item.order_item_id || product.item_id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-white border border-zinc-200/70"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-14 h-14 rounded-lg bg-[#f2f4f5] overflow-hidden shrink-0 flex items-center justify-center p-1">
                              {imageSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={imageSrc}
                                  alt={product.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <RobloxAvatarPlaceholder />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4
                                className="font-semibold text-xs text-[#191919] truncate"
                                title={product.title}
                              >
                                {product.title}
                              </h4>
                              <span className="text-[11px] text-zinc-500 block">
                                Qtd: {item.quantity}x • Vendedor: @{sellerName} • Roblox Asset ID:{' '}
                                {product.roblox_asset_id || 'UGC'}
                              </span>

                              {has3D && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md mt-0.5">
                                  <FileCode2 className="w-3 h-3" />
                                  <span>
                                    Objeto 3D Roblox (.{product.model_3d_format || 'rbxm'}) disponível
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                            <div className="flex items-center gap-1.5 font-bold text-xs text-[#191919]">
                              <RobuxIcon className="w-3.5 h-3.5" />
                              <span>
                                {(
                                  Number(item.robux_at_purchase || product.price) * item.quantity
                                ).toLocaleString('pt-BR')}{' '}
                                Robux
                              </span>
                            </div>

                            {/* Botão de Download do Objeto 3D Roblox */}
                            {has3D && (
                              <a
                                href={getDownload3DUrl(product.item_id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/20 flex items-center gap-1.5"
                                title={`Baixar objeto 3D (${product.model_3d_filename || 'item.rbxm'})`}
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Baixar 3D (.rbxm)</span>
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Resumo do Pedido */}
                  <div className="flex items-center justify-between pt-2 text-xs">
                    <span className="text-zinc-500">
                      Total de itens: <strong>{totalItemsCount}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500">Total pago:</span>
                      <div className="flex items-center gap-1 font-black text-sm text-[#191919]">
                        <RobuxIcon className="w-4 h-4 text-[#191919]" />
                        <span>{Number(order.total_robux).toLocaleString('pt-BR')} Robux</span>
                        <span className="text-xs text-zinc-500 font-normal">
                          (R$ {Number(order.total_price).toFixed(2)})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
