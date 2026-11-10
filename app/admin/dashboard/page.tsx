'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  OrderItem,
  Notification,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getSellerSales,
  IStripeConnectStatusData,
} from '@/lib/api';
import { SellerSalesCharts } from '@/components/seller/seller-sales-charts';
import {
  BestSellerProduct,
  DashboardHeader,
  DashboardPayoutBanner,
  DashboardKpiCards,
  DashboardBestSellers,
  DashboardSalesTable,
} from '@/components/admin/dashboard';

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

  const [stripeStatus, setStripeStatus] = useState<IStripeConnectStatusData>({
    hasAccount: Boolean(user?.stripe_account_id),
    accountId: user?.stripe_account_id || null,
    status: user?.stripe_account_status || 'unconfigured',
    transfersEnabled: user?.stripe_account_status === 'active',
    payoutsEnabled: user?.stripe_account_status === 'active',
    chargesEnabled: user?.stripe_account_status === 'active',
  });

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
      setSales(res.data || []);
    } catch {
      setSales([]);
    } finally {
      setIsLoadingSales(false);
    }
  }, []);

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
    let isCancelled = false;

    // Carga inicial
    loadNotifications();
    loadSales();

    // Polling a cada 30 segundos (evita sobrecarga e congelamentos no Chrome)
    const timer = setInterval(() => {
      if (!isCancelled) {
        loadNotifications();
        loadSales();
      }
    }, 30000);

    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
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

  // Métricas Consolidadas
  const salesStats = useMemo(() => {
    const totalOrders = new Set(sellerSales.map((s) => s.order_id)).size || sellerSales.length;
    const totalBRLEarned = sellerSales.reduce(
      (acc, s) =>
        acc + Number(s.price_at_purchase || s.product?.price || 0) * (s.quantity || 1),
      0
    );
    const totalItemsSold = sellerSales.reduce((acc, s) => acc + (s.quantity || 1), 0);
    const averageTicket = totalOrders > 0 ? totalBRLEarned / totalOrders : 0;

    const totalPlatformFee = sellerSales.reduce((acc, s) => {
      if (s.platform_fee !== undefined && s.platform_fee !== null) return acc + Number(s.platform_fee);
      const gross = Number(s.price_at_purchase || s.product?.price || 0) * (s.quantity || 1);
      return acc + Math.round(gross * 0.025 * 100) / 100;
    }, 0);

    const totalNetRevenue = sellerSales.reduce((acc, s) => {
      if (s.seller_amount !== undefined && s.seller_amount !== null) return acc + Number(s.seller_amount);
      const gross = Number(s.price_at_purchase || s.product?.price || 0) * (s.quantity || 1);
      const fee = Math.round(gross * 0.025 * 100) / 100;
      return acc + (gross - fee);
    }, 0);

    return {
      totalOrders,
      totalBRLEarned,
      totalItemsSold,
      averageTicket,
      totalPlatformFee,
      totalNetRevenue,
      platformFeeRate: 2.5,
      netRate: 97.5,
    };
  }, [sellerSales]);

  // Verifica se o criador já cadastrou sua conta de recebimento
  const hasPayoutAccount = useMemo(() => {
    return Boolean(
      user?.pix_key ||
      (user?.bank_name && user?.bank_account) ||
      user?.stripe_account_id
    );
  }, [user]);

  // Ranking de Produtos Mais Vendidos
  const bestSellingProducts = useMemo(() => {
    const map = new Map<number, BestSellerProduct>();

    for (const sale of sellerSales) {
      const prodId = sale.product_id;
      const qty = Number(sale.quantity || 1);
      const price = Number(sale.price_at_purchase || sale.product?.price || 0);
      const revenue = price * qty;

      const existing = map.get(prodId);
      if (existing) {
        existing.totalQuantity += qty;
        existing.totalRevenue += revenue;
        existing.orderCount += 1;
      } else {
        map.set(prodId, {
          productId: prodId,
          title: sale.product?.title || `Item #${prodId}`,
          thumbnailUrl:
            sale.product?.thumbnail_url || sale.product?.image_front_url || null,
          assetType: sale.product?.asset_type || 'outro',
          price: price,
          totalQuantity: qty,
          totalRevenue: revenue,
          orderCount: 1,
          percentage: 0,
        });
      }
    }

    const totalUnits = Array.from(map.values()).reduce((acc, p) => acc + p.totalQuantity, 0);

    const sorted = Array.from(map.values()).sort(
      (a, b) => b.totalQuantity - a.totalQuantity || b.totalRevenue - a.totalRevenue
    );

    return sorted.map((item) => ({
      ...item,
      percentage: totalUnits > 0 ? Math.round((item.totalQuantity / totalUnits) * 100) : 0,
    }));
  }, [sellerSales]);

  // Filtros aplicados na listagem de vendas
  const filteredSalesList = useMemo(() => {
    return sellerSales.filter((s) => {
      // 1. Busca textual
      if (salesSearch.trim()) {
        const q = salesSearch.toLowerCase().trim();
        const buyerName = s.order?.buyer?.username?.toLowerCase() || '';
        const title = s.product?.title?.toLowerCase() || '';
        const tx = s.order?.transaction_code?.toLowerCase() || '';
        const itemId = String(s.product_id);

        const matches =
          buyerName.includes(q) ||
          title.includes(q) ||
          tx.includes(q) ||
          itemId.includes(q);
        if (!matches) return false;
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

      {/* Header Superior com Notificações */}
      <DashboardHeader
        notifications={notifications}
        unreadCount={unreadCount}
        isNotificationsOpen={isNotificationsOpen}
        setIsNotificationsOpen={setIsNotificationsOpen}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
        onLogout={logout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner de Status da Conta de Recebimento */}
        <DashboardPayoutBanner
          stripeStatus={stripeStatus}
          hasPayoutAccount={hasPayoutAccount}
        />

        {/* 1. Cards de KPIs de Vendas e Repasse */}
        <DashboardKpiCards salesStats={salesStats} />

        {/* 2. Gráficos de Vendas */}
        <SellerSalesCharts sales={sellerSales} bestSellers={bestSellingProducts} />

        {/* 3. Ranking de Produtos Mais Vendidos */}
        <DashboardBestSellers
          bestSellingProducts={bestSellingProducts}
          onRefresh={() => {
            loadNotifications();
            loadSales();
            showToast('Dados e ranking atualizados com o banco de dados!');
          }}
        />

        {/* 4. Tabela de Histórico com Filtragens Avançadas */}
        <DashboardSalesTable
          sales={filteredSalesList}
          isLoading={isLoadingSales}
          salesSearch={salesSearch}
          setSalesSearch={setSalesSearch}
          filterCategory={filterCategory}
          setFilterCategory={setFilterCategory}
          filterPeriod={filterPeriod}
          setFilterPeriod={setFilterPeriod}
          copiedTx={copiedTx}
          onCopyTx={(tx) => copyToClipboard(tx, 'Código TX')}
        />
      </main>
    </div>
  );
}
