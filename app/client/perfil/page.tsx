'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Shield,
  Calendar,
  Gamepad2,
  Heart,
  Receipt,
  ShoppingCart,
  ArrowLeft,
  LogOut,
  Boxes,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  Package,
  ExternalLink,
  Loader2,
  Clock,
  Users,
  Percent,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { OrderItem, getSellerSales, resolveFileUrl } from '@/lib/api';
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';
import { SellerSalesCharts } from '@/components/seller/seller-sales-charts';

// Ícone oficial Robux
function RobuxIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18.89 4.11L19.89 5.84L15.78 20.89L3.11 17.89L2.11 16.16L6.22 1.11L18.89 4.11ZM13.89 9.89L10.11 9L9.22 12.11L13 13L13.89 9.89Z"
      />
    </svg>
  );
}

export default function ClientPerfilPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [ordersCount, setOrdersCount] = useState(0);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);

  // Vendas do Vendedor
  const [sales, setSales] = useState<OrderItem[]>([]);
  const [isLoadingSales, setIsLoadingSales] = useState(false);

  useEffect(() => {
    try {
      const orders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
      setOrdersCount(Array.isArray(orders) ? orders.length : 0);

      const favs = JSON.parse(localStorage.getItem('ugc_favorites_ids') || '[]');
      setFavoritesCount(Array.isArray(favs) ? favs.length : 0);

      const cart = JSON.parse(localStorage.getItem('ugc_user_cart') || '[]');
      setCartCount(
        Array.isArray(cart)
          ? cart.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0)
          : 0
      );
    } catch {}
  }, []);

  // Carregar vendas caso seja vendedor/criador
  const loadSellerSales = useCallback(async () => {
    if (!isCreatorOrAdmin) return;
    setIsLoadingSales(true);
    try {
      const res = await getSellerSales();
      if (res && res.data && Array.isArray(res.data)) {
        setSales(res.data);
      } else {
        // Fallback local
        const localOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        if (Array.isArray(localOrders) && localOrders.length > 0) {
          const items: OrderItem[] = [];
          localOrders.forEach((o: any) => {
            if (Array.isArray(o.items)) {
              o.items.forEach((it: any) => {
                items.push({
                  order_item_id: it.order_item_id || Math.random(),
                  order_id: o.order_id || 1,
                  product_id: it.product_id,
                  quantity: it.quantity || 1,
                  price_at_purchase: it.price_at_purchase || it.product?.price || 0,
                  robux_at_purchase: it.robux_at_purchase || it.product?.price || 0,
                  created_at: it.created_at || o.created_at || new Date().toISOString(),
                  product: it.product,
                  order: {
                    order_id: o.order_id,
                    transaction_code: o.transaction_code || `TX-ROBLOX-${o.order_id}`,
                    buyer: o.buyer || {
                      user_id: o.buyer_id || 1,
                      username: 'Comprador Roblox',
                      email: 'cliente@roblox.com',
                    },
                  },
                });
              });
            }
          });
          setSales(items);
        }
      }
    } catch {
      // Fallback
      try {
        const localOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        if (Array.isArray(localOrders) && localOrders.length > 0) {
          const items: OrderItem[] = [];
          localOrders.forEach((o: any) => {
            if (Array.isArray(o.items)) {
              o.items.forEach((it: any) => {
                items.push({
                  order_item_id: it.order_item_id || Math.random(),
                  order_id: o.order_id || 1,
                  product_id: it.product_id,
                  quantity: it.quantity || 1,
                  price_at_purchase: it.price_at_purchase || it.product?.price || 0,
                  robux_at_purchase: it.robux_at_purchase || it.product?.price || 0,
                  created_at: it.created_at || o.created_at || new Date().toISOString(),
                  product: it.product,
                  order: {
                    order_id: o.order_id,
                    transaction_code: o.transaction_code || `TX-ROBLOX-${o.order_id}`,
                    buyer: o.buyer || {
                      user_id: o.buyer_id || 1,
                      username: 'Comprador Roblox',
                      email: 'cliente@roblox.com',
                    },
                  },
                });
              });
            }
          });
          setSales(items);
        }
      } catch {}
    } finally {
      setIsLoadingSales(false);
    }
  }, [isCreatorOrAdmin]);

  useEffect(() => {
    loadSellerSales();
  }, [loadSellerSales]);

  // Estatísticas de Vendas (Taxa Fixa da Plataforma: 2,5% • Repasse do Criador: 97,5%)
  const sellerStats = useMemo(() => {
    const totalOrders = sales.length;
    const totalBRL = sales.reduce(
      (acc, s) => acc + Number(s.price_at_purchase || s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1),
      0
    );
    const totalRobux = brlToRobux(totalBRL);
    const totalItems = sales.reduce((acc, s) => acc + (s.quantity || 1), 0);

    const totalPlatformFee = sales.reduce((acc, s) => {
      if (s.platform_fee !== undefined && s.platform_fee !== null) return acc + Number(s.platform_fee);
      const gross = Number(s.price_at_purchase || s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1);
      return acc + Math.round(gross * 0.025 * 100) / 100;
    }, 0);

    const totalNetRevenue = sales.reduce((acc, s) => {
      if (s.seller_amount !== undefined && s.seller_amount !== null) return acc + Number(s.seller_amount);
      const gross = Number(s.price_at_purchase || s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1);
      const fee = Math.round(gross * 0.025 * 100) / 100;
      return acc + (gross - fee);
    }, 0);

    return { totalOrders, totalBRL, totalRobux, totalItems, totalPlatformFee, totalNetRevenue };
  }, [sales]);

  const hasPayoutAccount = useMemo(() => {
    return Boolean(
      user?.pix_key ||
      (user?.bank_name && user?.bank_account) ||
      user?.stripe_account_id
    );
  }, [user]);

  // Ranking de produtos mais vendidos
  const bestSellers = useMemo(() => {
    const map = new Map<number, any>();
    for (const sale of sales) {
      const pid = sale.product_id;
      const qty = Number(sale.quantity || 1);
      const price = Number(sale.price_at_purchase || sale.robux_at_purchase || sale.product?.price || 0);
      const rev = price * qty;
      const rbx = brlToRobux(rev);

      const existing = map.get(pid);
      if (existing) {
        existing.totalQuantity += qty;
        existing.totalRevenue += rev;
        existing.totalRobux += rbx;
        existing.orderCount += 1;
      } else {
        map.set(pid, {
          productId: pid,
          title: sale.product?.title || `Item #${pid}`,
          thumbnailUrl:
            sale.product?.thumbnail_url ||
            (sale.product as any)?.image_front_url ||
            null,
          assetType: sale.product?.asset_type || 'accessory',
          price: price,
          totalQuantity: qty,
          totalRevenue: rev,
          totalRobux: rbx,
          orderCount: 1,
          percentage: 0,
        });
      }
    }
    const list = Array.from(map.values());
    const totalUnits = list.reduce((acc, it) => acc + it.totalQuantity, 0);
    list.forEach((it) => {
      it.percentage = totalUnits > 0 ? Math.round((it.totalQuantity / totalUnits) * 100) : 0;
    });
    return list.sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [sales]);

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
            <div className="flex items-center gap-2 text-zinc-800 font-bold text-sm sm:text-base">
              <User className="w-4 h-4 text-indigo-600" />
              <span>Meu Perfil</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xl">
            <Link
              href="/client/favoritos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meus Favoritos"
            >
              <Heart className="w-5 h-5" />
            </Link>

            <Link
              href="/client/pedidos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meus Pedidos"
            >
              <Receipt className="w-5 h-5" />
            </Link>

            <Link
              href="/client/carrinho"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meu Carrinho"
            >
              <ShoppingCart className="w-5 h-5" />
            </Link>

            {isCreatorOrAdmin && (
              <Link
                href="/admin/perfil"
                className="hidden md:flex h-9 px-3 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold items-center gap-1.5 transition-colors"
              >
                <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                <span>Painel de Vendas</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="max-w-[1050px] w-full mx-auto px-4 sm:px-8 py-8 flex-1 space-y-8">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
          <Link
            href="/client/home"
            className="text-xs text-zinc-500 hover:text-zinc-800 flex items-center gap-1 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Catálogo do Mercado</span>
          </Link>

          <button
            onClick={logout}
            className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Encerrar Sessão</span>
          </button>
        </div>

        {/* Card de Identificação do Usuário */}
        <div className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-3xl font-extrabold shadow-md shrink-0">
              {user?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatar_url}
                  alt={user.username}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl font-black text-[#191919]">{user?.username || 'Usuário'}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    user?.role === 'creator'
                      ? 'bg-purple-100 text-purple-700'
                      : user?.role === 'admin'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {user?.role === 'creator'
                    ? 'Criador UGC / Vendedor'
                    : user?.role === 'admin'
                    ? 'Administrador'
                    : 'Comprador (Buyer)'}
                </span>
              </div>
              <p className="text-xs text-zinc-500 flex items-center justify-center sm:justify-start gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{user?.email || 'email@exemplo.com'}</span>
              </p>
              {user?.roblox_user_id && (
                <p className="text-xs text-zinc-500 flex items-center justify-center sm:justify-start gap-1.5 font-mono">
                  <Gamepad2 className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Roblox ID: {user.roblox_user_id}</span>
                </p>
              )}
            </div>
          </div>

          {/* Cards de Métricas da Conta (Compras & Salvos) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-zinc-200">
            <Link
              href="/client/pedidos"
              className="p-4 rounded-2xl bg-white border border-zinc-200/80 hover:border-zinc-300 transition-colors space-y-1 block shadow-xs"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Meus Pedidos Feitos</span>
                <Receipt className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-black text-[#191919]">{ordersCount}</div>
              <span className="text-[11px] text-zinc-400">Compras registradas na loja</span>
            </Link>

            <Link
              href="/client/favoritos"
              className="p-4 rounded-2xl bg-white border border-zinc-200/80 hover:border-zinc-300 transition-colors space-y-1 block shadow-xs"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">Itens Favoritos</span>
                <Heart className="w-4 h-4 text-red-500" />
              </div>
              <div className="text-2xl font-black text-[#191919]">{favoritesCount}</div>
              <span className="text-[11px] text-zinc-400">Salvos na sua lista</span>
            </Link>

            <Link
              href="/client/carrinho"
              className="p-4 rounded-2xl bg-white border border-zinc-200/80 hover:border-zinc-300 transition-colors space-y-1 block shadow-xs"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium">No Carrinho</span>
                <ShoppingCart className="w-4 h-4 text-[#00a2ff]" />
              </div>
              <div className="text-2xl font-black text-[#191919]">{cartCount}</div>
              <span className="text-[11px] text-zinc-400">Prontos para checkout</span>
            </Link>
          </div>
        </div>

        {/* =========================================================================
         * SEÇÃO DE VENDAS DO VENDEDOR (SE FOR CRIADOR OU ADMIN)
         * ========================================================================= */}
        {isCreatorOrAdmin && (
          <div className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/50 via-white to-purple-50/30 p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-[#191919] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  <span>Suas Vendas como Criador & Vendedor UGC</span>
                </h2>
                <p className="text-xs text-zinc-500">
                  Resumo das compras feitas pelos clientes nos seus modelos 3D cadastrados.
                </p>
              </div>

              <Link
                href="/admin/perfil"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <span>Ver Extrato Completo de Vendas</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Banner de Repasse e Conta de Recebimento */}
            <div className="p-4 rounded-2xl border border-indigo-100 bg-white shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black tracking-wide border border-emerald-200">
                    <Percent className="w-3 h-3 text-emerald-700" />
                    <span>Taxa Fixa da Plataforma: 2,5% • Seu Repasse: 97,5%</span>
                  </span>

                  {hasPayoutAccount ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-indigo-700" />
                      <span>Conta de Recebimento Ativa</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                      <AlertCircle className="w-3 h-3 text-amber-700" />
                      <span>Conta de Recebimento Pendente</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500">
                  {hasPayoutAccount
                    ? 'A cada venda concluída, o sistema desconta automaticamente 2,5% e você recebe 97,5% líquido na sua conta configurada.'
                    : 'Cadastre sua chave PIX, dados bancários ou Stripe Connect para receber seus 97,5% das vendas.'}
                </p>
              </div>

              <Link
                href="/admin/perfil"
                className="px-3.5 py-1.5 rounded-xl border border-zinc-200 hover:border-indigo-300 bg-zinc-50 hover:bg-indigo-50 text-zinc-800 hover:text-indigo-700 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Wallet className="w-3.5 h-3.5 text-indigo-600" />
                <span>{hasPayoutAccount ? 'Ver Conta de Recebimento' : 'Configurar Conta'}</span>
              </Link>
            </div>

            {/* Cards de Métricas de Vendas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs space-y-1">
                <span className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  Vendas Concluídas
                </span>
                <div className="text-2xl font-black text-zinc-900">
                  {sellerStats.totalOrders}
                </div>
                <span className="text-[11px] text-zinc-400">{sellerStats.totalItems} itens vendidos</span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs space-y-1">
                <span className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
                  <RobuxIcon className="w-3.5 h-3.5 text-indigo-600" />
                  Faturamento Bruto (100%)
                </span>
                <div className="text-2xl font-black text-zinc-900">
                  {formatBRL(sellerStats.totalBRL)}
                </div>
                <span className="text-[11px] text-zinc-400">
                  ≈ {formatRobux(sellerStats.totalRobux)} gerados
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs space-y-1">
                <span className="text-xs font-medium text-zinc-500 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-indigo-600" />
                  Taxa Plataforma (-2,5%)
                </span>
                <div className="text-2xl font-black text-indigo-700">
                  {formatBRL(sellerStats.totalPlatformFee)}
                </div>
                <span className="text-[11px] text-zinc-400">Taxa fixa do sistema</span>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-b from-emerald-50/50 to-white border border-emerald-200 shadow-xs space-y-1">
                <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                  Repasse Líquido (+97,5%)
                </span>
                <div className="text-2xl font-black text-emerald-600">
                  {formatBRL(sellerStats.totalNetRevenue)}
                </div>
                <span className="text-[11px] text-emerald-700 font-medium">Líquido para o criador</span>
              </div>
            </div>

            {/* Gráficos de Vendas Shadcn UI */}
            <div className="pt-2">
              <SellerSalesCharts sales={sales} bestSellers={bestSellers} />
            </div>

            {/* Lista Resumida de Vendas Recentes */}
            {isLoadingSales ? (
              <div className="p-6 text-center text-zinc-400 flex items-center justify-center gap-2 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span>Carregando extrato de vendas...</span>
              </div>
            ) : sales.length === 0 ? (
              <div className="p-6 text-center text-zinc-500 bg-white rounded-2xl border border-zinc-200/80 space-y-2">
                <p className="text-xs font-semibold text-zinc-700">
                  Você ainda não possui vendas concluídas.
                </p>
                <p className="text-[11px] text-zinc-400">
                  Cadastre novos produtos no seu estoque para começar a vender para jogadores Roblox.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="text-xs font-bold text-zinc-700 block">Últimas Vendas:</span>
                <div className="space-y-2">
                  {sales.slice(0, 5).map((sale) => {
                    const product = sale.product;
                    const thumb = product
                      ? resolveFileUrl(product.image_front_url || product.thumbnail_url)
                      : null;
                    const buyer = sale.order?.buyer?.username || 'Cliente Roblox';
                    const lineBRL =
                      Number(sale.price_at_purchase || sale.robux_at_purchase || product?.price || 0) * (sale.quantity || 1);
                    const lineFee =
                      sale.platform_fee !== undefined && sale.platform_fee !== null
                        ? Number(sale.platform_fee)
                        : Math.round(lineBRL * 0.025 * 100) / 100;
                    const lineNet =
                      sale.seller_amount !== undefined && sale.seller_amount !== null
                        ? Number(sale.seller_amount)
                        : lineBRL - lineFee;

                    return (
                      <div
                        key={sale.order_item_id}
                        className="p-3 rounded-2xl bg-white border border-zinc-200/80 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={product?.title || 'Produto'}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <Package className="w-4 h-4 text-zinc-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-zinc-900 block truncate">
                              {product?.title || `Item #${sale.product_id}`}
                            </span>
                            <span className="text-[11px] text-zinc-500">
                              Comprador: @{buyer} • {sale.quantity}x un.
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0 space-y-0.5">
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-zinc-500 text-[11px]">
                              Bruto: {formatBRL(lineBRL)}
                            </span>
                            <span className="font-bold text-emerald-600">
                              Líquido (97,5%): {formatBRL(lineNet)}
                            </span>
                          </div>
                          <div className="flex items-center justify-end gap-2 text-[10px] text-zinc-400">
                            <span>Taxa 2,5%: {formatBRL(lineFee)}</span>
                            <span>•</span>
                            <span>
                              {sale.created_at
                                ? new Date(sale.created_at).toLocaleDateString('pt-BR')
                                : 'Hoje'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Informações de Permissões */}
        <div className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#191919] flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" />
            <span>Permissões e Nível de Acesso da Sua Conta</span>
          </h2>

          {user?.role === 'buyer' ? (
            <div className="space-y-2 text-xs text-zinc-600 leading-relaxed">
              <p>
                Sua conta possui permissão de <strong>Comprador (buyer)</strong>. Você tem acesso livre
                a todas as áreas do cliente:
              </p>
              <ul className="list-disc list-inside space-y-1 text-zinc-700 pl-1 font-medium">
                <li>Catálogo oficial de produtos e Mercado Roblox</li>
                <li>Carrinho de compras interativo</li>
                <li>Lista de itens favoritos</li>
                <li>Histórico detalhado de pedidos realizados</li>
                <li>Perfil pessoal com dados cadastrais</li>
              </ul>
              <p className="text-[11px] text-zinc-400 pt-1">
                * As áreas administrativas e de controle de estoque são restritas para Criadores UGC (creator) e Administradores (admin).
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-zinc-600 leading-relaxed">
              <p>
                Sua conta possui permissão de <strong>Criador UGC (creator)</strong>. Você tem acesso total
                para gerenciar o catálogo, publicar novos modelos e controlar estoques:
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/admin/dashboard"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Painel do Criador (Dashboard)</span>
                </Link>

                <Link
                  href="/admin/perfil"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Perfil Completo com Vendas</span>
                </Link>

                <Link
                  href="/admin/estoque"
                  className="px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-zinc-800 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Boxes className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tela de Estoque & Catálogo</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
