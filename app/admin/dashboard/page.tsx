'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Users,
  Package,
  LogOut,
  ExternalLink,
  CheckCircle2,
  Gamepad2,
  ArrowRight,
  Tags,
  Plus,
  Edit3,
  Boxes,
  Search,
  Check,
  Sparkles,
  Loader2,
  ShoppingBag,
  DollarSign,
  RefreshCw,
  Bell,
  BellRing,
  CheckCheck,
  TrendingUp,
  Award,
  Flame,
  ArrowUpRight,
  Filter,
  Calendar,
  Layers,
  Copy,
  Percent,
  Wallet,
  AlertCircle,
  Building2,
  Landmark,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  OrderItem,
  Notification,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getSellerSales,
  getSellerAnalytics,
  resolveFileUrl,
} from '@/lib/api';
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';
import { SellerSalesCharts } from '@/components/seller/seller-sales-charts';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

// Ícone Robux Oficial
function RobuxIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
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

interface BestSellerProduct {
  productId: number;
  title: string;
  thumbnailUrl?: string | null;
  assetType: string;
  price: number;
  totalQuantity: number;
  totalRevenue: number;
  totalRobux: number;
  orderCount: number;
  percentage: number;
  robloxAssetId?: string | null;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();

  // Vendas do Vendedor
  const [sales, setSales] = useState<OrderItem[]>([]);
  const [isLoadingSales, setIsLoadingSales] = useState(false);

  // Notificações de Vendas
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Filtros na tabela de vendas
  const [salesSearch, setSalesSearch] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'today' | '7days' | '30days'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [copiedTx, setCopiedTx] = useState<string | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTx(text);
    showToast(`${label} copiado!`);
    setTimeout(() => setCopiedTx(null), 2000);
  };

  const loadNotifications = useCallback(async () => {
    try {
      const res = await getNotifications();
      if (res.data) {
        setNotifications(res.data);
        setUnreadCount(res.data.filter((n) => !n.is_read).length);
      }
    } catch { }
  }, []);

  const loadSales = useCallback(async () => {
    setIsLoadingSales(true);
    try {
      const res = await getSellerSales();
      let apiSales: OrderItem[] = res.data || [];

      // Mescla com fallback local para testes imediatos sem perda de dados
      try {
        const localOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        if (Array.isArray(localOrders)) {
          for (const order of localOrders) {
            if (Array.isArray(order.items)) {
              for (const it of order.items) {
                const prod = it.product;
                const matchesSeller =
                  prod?.creator_id === user?.user_id ||
                  it.seller_id === user?.user_id ||
                  user?.role === 'admin';

                if (matchesSeller) {
                  const alreadyExists = apiSales.some(
                    (s) =>
                      s.order_id === order.order_id &&
                      s.product_id === (it.product_id || prod?.item_id)
                  );
                  if (!alreadyExists) {
                    apiSales.push({
                      order_item_id:
                        it.order_item_id || Math.floor(Math.random() * 900000) + 100000,
                      order_id: order.order_id,
                      product_id: it.product_id || prod?.item_id,
                      seller_id: prod?.creator_id || user?.user_id,
                      quantity: it.quantity || 1,
                      price_at_purchase: it.price_at_purchase || prod?.price || 0,
                      robux_at_purchase:
                        it.robux_at_purchase || brlToRobux(prod?.price || 0),
                      created_at: order.created_at || new Date().toISOString(),
                      product: prod,
                      order: {
                        order_id: order.order_id,
                        transaction_code: order.transaction_code || `TX-${order.order_id}`,
                        buyer: order.buyer || {
                          user_id: 1,
                          username: 'Cliente Mercado',
                          email: 'comprador@roblox.com',
                        },
                      },
                    });
                  }
                }
              }
            }
          }
        }
      } catch { }

      setSales(apiSales);
    } catch {
      // Fallback
      try {
        const localOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        const fallbackSales: OrderItem[] = [];
        if (Array.isArray(localOrders)) {
          for (const order of localOrders) {
            if (Array.isArray(order.items)) {
              for (const it of order.items) {
                const prod = it.product;
                const matchesSeller =
                  prod?.creator_id === user?.user_id ||
                  it.seller_id === user?.user_id ||
                  user?.role === 'admin';

                if (matchesSeller) {
                  fallbackSales.push({
                    order_item_id:
                      it.order_item_id || Math.floor(Math.random() * 900000) + 100000,
                    order_id: order.order_id,
                    product_id: it.product_id || prod?.item_id,
                    seller_id: prod?.creator_id || user?.user_id,
                    quantity: it.quantity || 1,
                    price_at_purchase: it.price_at_purchase || prod?.price || 0,
                    robux_at_purchase:
                      it.robux_at_purchase || brlToRobux(prod?.price || 0),
                    created_at: order.created_at || new Date().toISOString(),
                    product: prod,
                    order: {
                      order_id: order.order_id,
                      transaction_code: order.transaction_code || `TX-${order.order_id}`,
                      buyer: order.buyer || {
                        user_id: 1,
                        username: 'Cliente Mercado',
                        email: 'comprador@roblox.com',
                      },
                    },
                  });
                }
              }
            }
          }
        }
        setSales(fallbackSales);
      } catch { }
    } finally {
      setIsLoadingSales(false);
    }
  }, [user]);

  const handleMarkAsRead = async (id: number) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch { }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      showToast('Todas as notificações foram marcadas como lidas.');
    } catch { }
  };

  useEffect(() => {
    loadNotifications();
    loadSales();

    const timer = setInterval(() => {
      loadNotifications();
      loadSales();
    }, 10000);

    return () => clearInterval(timer);
  }, [loadNotifications, loadSales]);

  // Vendas do vendedor logado
  const sellerSales = useMemo(() => {
    if (!user) return sales;
    return sales.filter((s) => {
      if (user.role === 'admin') return true;
      return (
        s.seller_id === user.user_id ||
        s.product?.creator_id === user.user_id
      );
    });
  }, [sales, user]);

  // Métricas Consolidadas (Taxa Fixa do Sistema de 2,5% e Repasse Líquido de 97,5%)
  const salesStats = useMemo(() => {
    const totalOrders = new Set(sellerSales.map((s) => s.order_id)).size || sellerSales.length;
    const totalBRLEarned = sellerSales.reduce(
      (acc, s) =>
        acc + Number(s.price_at_purchase || s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1),
      0
    );
    const totalRobuxEarned = brlToRobux(totalBRLEarned);
    const totalItemsSold = sellerSales.reduce((acc, s) => acc + (s.quantity || 1), 0);
    const averageTicket = totalOrders > 0 ? totalBRLEarned / totalOrders : 0;

    // Taxa da plataforma fixada em 2.5% e repasse líquido do criador em 97.5%
    const totalPlatformFee = sellerSales.reduce((acc, s) => {
      if (s.platform_fee !== undefined && s.platform_fee !== null) return acc + Number(s.platform_fee);
      const gross = Number(s.price_at_purchase || s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1);
      return acc + Math.round(gross * 0.025 * 100) / 100;
    }, 0);

    const totalNetRevenue = sellerSales.reduce((acc, s) => {
      if (s.seller_amount !== undefined && s.seller_amount !== null) return acc + Number(s.seller_amount);
      const gross = Number(s.price_at_purchase || s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1);
      const fee = Math.round(gross * 0.025 * 100) / 100;
      return acc + (gross - fee);
    }, 0);

    return {
      totalOrders,
      totalBRLEarned,
      totalRobuxEarned,
      totalItemsSold,
      averageTicket,
      totalPlatformFee,
      totalNetRevenue,
      platformFeeRate: 2.5,
      netRate: 97.5,
    };
  }, [sellerSales]);

  // Verifica se o criador já cadastrou sua conta de recebimento (PIX, Dados Bancários ou Stripe Connect)
  const hasPayoutAccount = useMemo(() => {
    return Boolean(
      user?.pix_key ||
      (user?.bank_name && user?.bank_account) ||
      user?.stripe_account_id
    );
  }, [user]);

  // Ranking de Produtos Mais Vendidos (Quais produtos venderam mais)
  const bestSellingProducts = useMemo(() => {
    const map = new Map<number, BestSellerProduct>();

    for (const sale of sellerSales) {
      const prodId = sale.product_id;
      const qty = Number(sale.quantity || 1);
      const price = Number(sale.price_at_purchase || sale.product?.price || 0);
      const revenue = price * qty;
      const robux = brlToRobux(revenue);

      const existing = map.get(prodId);
      if (existing) {
        existing.totalQuantity += qty;
        existing.totalRevenue += revenue;
        existing.totalRobux += robux;
        existing.orderCount += 1;
      } else {
        map.set(prodId, {
          productId: prodId,
          title: sale.product?.title || `Item #${prodId}`,
          thumbnailUrl:
            sale.product?.thumbnail_url ||
            (sale.product as any)?.image_front_url ||
            null,
          assetType: sale.product?.asset_type || 'accessory',
          price: price,
          totalQuantity: qty,
          totalRevenue: revenue,
          totalRobux: robux,
          orderCount: 1,
          percentage: 0,
          robloxAssetId: sale.product?.roblox_asset_id,
        });
      }
    }

    const list = Array.from(map.values());
    const totalUnits = list.reduce((acc, it) => acc + it.totalQuantity, 0);

    list.forEach((it) => {
      it.percentage = totalUnits > 0 ? Math.round((it.totalQuantity / totalUnits) * 100) : 0;
    });

    return list.sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [sellerSales]);

  // Vendas filtradas por busca, período e categoria
  const filteredSalesList = useMemo(() => {
    return sellerSales.filter((s) => {
      // 1. Filtro de Texto
      if (salesSearch.trim()) {
        const query = salesSearch.toLowerCase();
        const matchesQuery =
          s.product?.title?.toLowerCase().includes(query) ||
          s.order?.buyer?.username?.toLowerCase().includes(query) ||
          s.order?.transaction_code?.toLowerCase().includes(query) ||
          String(s.product_id).includes(query);

        if (!matchesQuery) return false;
      }

      // 2. Filtro de Categoria
      if (filterCategory !== 'all') {
        const assetType = s.product?.asset_type?.toLowerCase() || '';
        if (assetType !== filterCategory.toLowerCase()) return false;
      }

      // 3. Filtro de Período
      if (filterPeriod !== 'all') {
        const saleDate = s.created_at ? new Date(s.created_at) : new Date();
        const now = new Date();
        const diffHours = (now.getTime() - saleDate.getTime()) / (1000 * 3600);

        if (filterPeriod === 'today' && diffHours > 24) return false;
        if (filterPeriod === '7days' && diffHours > 24 * 7) return false;
        if (filterPeriod === '30days' && diffHours > 24 * 30) return false;
      }

      return true;
    });
  }, [sellerSales, salesSearch, filterCategory, filterPeriod]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans antialiased">
      
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-white border border-indigo-200 text-indigo-800 text-xs font-bold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <span className="font-extrabold text-slate-900 tracking-tight text-base sm:text-lg block">
                Painel do Vendedor UGC
              </span>
              <span className="text-[11px] text-indigo-600 font-bold uppercase tracking-wider block -mt-1">
                Vendas, Faturamento & Gráficos
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/client/home"
              className="text-xs font-semibold text-slate-700 hover:text-indigo-600 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Ver Vitrine do Mercado</span>
            </Link>

            <Link
              href="/admin/perfil"
              className="text-xs font-semibold text-slate-700 hover:text-indigo-600 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors shadow-xs"
            >
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Meu Perfil de Vendedor</span>
            </Link>

            {/* Sino de Notificações com Popover */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen((prev) => !prev)}
                className={`relative p-2 rounded-xl border transition-all cursor-pointer ${unreadCount > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                title="Notificações de Vendas"
              >
                {unreadCount > 0 ? (
                  <BellRing className="w-4 h-4 text-amber-600 animate-bounce" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}

                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white font-black text-[9px] shadow-sm animate-pulse leading-none">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Popover de Notificações */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Notificações de Vendas</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          {unreadCount} nova(s)
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-[11px] text-slate-500 hover:text-indigo-600 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Marcar todas lidas</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-slate-500 text-xs space-y-1">
                        <Bell className="w-6 h-6 mx-auto opacity-40 mb-1" />
                        <p className="font-medium">Nenhuma notificação ainda.</p>
                        <p className="text-[11px] text-slate-400">
                          Quando um comprador adquirir seu item, você receberá a notificação aqui em tempo real.
                        </p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.notification_id}
                          className={`pt-2.5 pb-2 flex items-start justify-between gap-3 text-xs transition-colors rounded-xl px-2.5 ${notif.is_read
                            ? 'opacity-80 bg-transparent'
                            : 'bg-indigo-50/70 border border-indigo-200'
                            }`}
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {!notif.is_read && (
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-ping" />
                              )}
                              <span className="font-bold text-slate-900 truncate block">
                                {notif.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-snug">
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-slate-400 block">
                              {new Date(notif.created_at).toLocaleDateString('pt-BR')} às{' '}
                              {new Date(notif.created_at).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>

                          {!notif.is_read && (
                            <button
                              onClick={() => handleMarkAsRead(notif.notification_id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 cursor-pointer shrink-0"
                              title="Marcar como lida"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={logout}
              className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              title="Encerrar Sessão"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* BANNER DE REPASSE E STATUS DA CONTA DE RECEBIMENTO */}
        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-violet-50/60 to-white p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black tracking-wide border border-emerald-200">
                <Percent className="w-3 h-3 text-emerald-700" />
                <span>Taxa Fixa do Sistema: 2,5% • Seu Repasse: 97,5%</span>
              </span>

              {hasPayoutAccount ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold border border-indigo-200">
                  <CheckCircle2 className="w-3 h-3 text-indigo-700" />
                  <span>Conta de Recebimento Ativa</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-300 animate-pulse">
                  <AlertCircle className="w-3 h-3 text-amber-700" />
                  <span>Conta de Recebimento Pendente</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {hasPayoutAccount ? (
                <>
                  Seus repasses automáticos de <strong>97,5%</strong> estão vinculados a:{' '}
                  {user?.pix_key ? (
                    <span className="font-mono font-bold text-slate-800">Chave PIX ({user.pix_key})</span>
                  ) : user?.bank_name ? (
                    <span className="font-semibold text-slate-800">{user.bank_name} • Ag {user.bank_agency} / Cc {user.bank_account}</span>
                  ) : user?.stripe_account_id ? (
                    <span className="font-semibold text-slate-800">Stripe Connect ({user.stripe_account_id})</span>
                  ) : null}
                  . A plataforma retém apenas a taxa operacional de <strong>2,5%</strong> no ato de cada compra.
                </>
              ) : (
                <>
                  Você ainda não cadastrou seus dados bancários, chave PIX ou Stripe Connect para receber o repasse líquido de <strong>97,5%</strong> das suas vendas. Cadastre agora para receber seus pagamentos.
                </>
              )}
            </p>
          </div>

          <Link
            href="/admin/perfil"
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 shadow-xs ${hasPayoutAccount
              ? 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 hover:text-indigo-600'
              : 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
              }`}
          >
            <Wallet className="w-4 h-4" />
            <span>{hasPayoutAccount ? 'Gerenciar Conta de Recebimento' : 'Cadastrar Conta de Recebimento'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 1. CARDS DE KPIS DE VENDAS E REPASSE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-slate-200 shadow-xs bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-slate-500">Vendas Concluídas</span>
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-slate-900">{salesStats.totalOrders}</div>
              <p className="text-[11px] text-slate-400 mt-1">{salesStats.totalItemsSold} itens faturados</p>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-xs bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-slate-500">Faturamento Bruto (100%)</span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <DollarSign className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {formatBRL(salesStats.totalBRLEarned)}
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1 font-medium">
                <RobuxIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>≈ {formatRobux(salesStats.totalRobuxEarned)} gerados</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-xs bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-semibold text-slate-500">Taxa Plataforma (-2,5%)</span>
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Percent className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-black text-indigo-700">
                {formatBRL(salesStats.totalPlatformFee)}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Taxa fixa do sistema retida</p>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/80 shadow-xs bg-gradient-to-b from-emerald-50/40 to-white">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <span className="text-xs font-bold text-emerald-800">Seu Repasse Líquido (+97,5%)</span>
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                <Wallet className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600">
                {formatBRL(salesStats.totalNetRevenue)}
              </div>
              <p className="text-[11px] text-emerald-700 font-medium mt-1">Valor líquido a receber na conta</p>
            </CardContent>
          </Card>
        </div>

        {/* =========================================================================
         * 2. GRÁFICOS SHADCN UI (RECHARTS INTEGRADO)
         * ========================================================================= */}
        <SellerSalesCharts sales={sellerSales} bestSellers={bestSellingProducts} />

        {/* =========================================================================
         * 3. RANKING DE PRODUTOS MAIS VENDIDOS (COM PODIUM E AÇÃO DE ALTERAR)
         * ========================================================================= */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500" />
                <span>Quais Produtos Venderam Mais (Ranking de Sucesso)</span>
              </h2>
              <p className="text-xs text-slate-500">
                Classificação dos itens do seu estoque com maior aceitação e volume de compras pelos jogadores.
              </p>
            </div>

            <button
              onClick={() => {
                loadNotifications();
                loadSales();
                showToast('Dados e ranking atualizados com o banco de dados!');
              }}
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
                    className={`border transition-all flex flex-col justify-between ${isTop1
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
                            {item.robloxAssetId ? ` • Asset: ${item.robloxAssetId}` : ''}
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

        {/* =========================================================================
         * 4. TABELA DE HISTÓRICO COM FILTRAGENS AVANÇADAS
         * ========================================================================= */}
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
              {filteredSalesList.length} {filteredSalesList.length === 1 ? 'venda' : 'vendas'} listada(s)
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
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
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
                  onClick={() => setFilterPeriod('all')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === 'all'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setFilterPeriod('today')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === 'today'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Hoje
                </button>
                <button
                  onClick={() => setFilterPeriod('7days')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${filterPeriod === '7days'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  7 Dias
                </button>
                <button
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
            {isLoadingSales ? (
              <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-2 text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                <span>Carregando vendas do vendedor...</span>
              </div>
            ) : filteredSalesList.length === 0 ? (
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
                      <th className="py-3 px-4">Taxa (2,5%)</th>
                      <th className="py-3 px-4">Seu Repasse (97,5%)</th>
                      <th className="py-3 px-4">Data / Transação</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSalesList.map((sale) => {
                      const product = sale.product;
                      const thumb = product
                        ? resolveFileUrl(
                          (product as any).image_front_url || product.thumbnail_url
                        )
                        : null;
                      const buyerUsername = sale.order?.buyer?.username || 'Cliente Mercado';
                      const txCode = sale.order?.transaction_code || `TX-#${sale.order_id}`;
                      const lineBRL =
                        Number(sale.price_at_purchase || sale.robux_at_purchase || product?.price || 0) *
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
                            <span className="text-[10px] text-slate-400 block font-mono">
                              ≈ {formatRobux(brlToRobux(lineBRL))}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md text-[11px] border border-indigo-100">
                              <Percent className="w-2.5 h-2.5" />
                              {formatBRL(lineFee)}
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
                                onClick={() => copyToClipboard(txCode, 'Código TX')}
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

      </main>
    </div>
  );
}
