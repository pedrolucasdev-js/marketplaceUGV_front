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
  ArrowLeft,
  Tags,
  Plus,
  Edit3,
  Trash2,
  Boxes,
  Search,
  Check,
  X,
  Clock,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  ShoppingBag,
  DollarSign,
  AlertCircle,
  Archive,
  RefreshCw,
  Bell,
  BellRing,
  CheckCheck,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  AssetType,
  ProductStatus,
  getProducts,
  updateProduct,
  deleteProduct,
  resolveFileUrl,
  CreateProductPayload,
  UpdateProductPayload,
  Notification,
  OrderItem,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getSellerSales,
} from '@/lib/api';
import { ProductFormModal } from '../estoque/page';

// Ícone Robux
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

const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  hat: 'Chapéu',
  shirt: 'Camisa',
  pants: 'Calça',
  accessory: 'Acessório',
  gear: 'Equipamento',
  other: 'Outro',
};

const STATUS_BADGES: Record<
  ProductStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  published: {
    label: 'Publicado',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
  },
  draft: {
    label: 'Rascunho',
    bg: 'bg-zinc-800',
    text: 'text-zinc-400',
    border: 'border-zinc-700',
  },
  pending_review: {
    label: 'Em Revisão',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  rejected: {
    label: 'Rejeitado',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
  archived: {
    label: 'Arquivado',
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
  },
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Estados de Busca e Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modais de Criação e Alteração de Produtos
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Notificações de Vendas (Recebidas em tempo real ao cliente comprar)
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Vendas do Vendedor
  const [sales, setSales] = useState<OrderItem[]>([]);
  const [isLoadingSales, setIsLoadingSales] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Carregar produtos da API
  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const res = await getProducts({ limit: 100 });
      setProducts(res.data.products || []);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setApiError(error.message || 'Erro ao conectar com a API.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await getNotifications();
      if (res.data) {
        setNotifications(res.data);
        setUnreadCount(res.data.filter((n) => !n.is_read).length);
      }
    } catch {}
  }, []);

  const loadSales = useCallback(async () => {
    setIsLoadingSales(true);
    try {
      const res = await getSellerSales();
      if (res.data) {
        setSales(res.data);
      }
    } catch {}
    finally {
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
    } catch {}
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      showToast('Todas as notificações foram marcadas como lidas.');
    } catch {}
  };

  useEffect(() => {
    loadProducts();
    loadNotifications();
    loadSales();

    // Polling periódico a cada 8 segundos para capturar compras de clientes
    const timer = setInterval(() => {
      loadNotifications();
      loadSales();
    }, 8000);

    return () => clearInterval(timer);
  }, [loadProducts, loadNotifications, loadSales]);

  // Alternar Status rápido (Publicado <-> Rascunho)
  const handleToggleStatus = async (product: Product) => {
    const nextStatus: ProductStatus = product.status === 'published' ? 'draft' : 'published';
    try {
      await updateProduct(product.item_id, {
        status: nextStatus,
        title: product.title,
        price: Number(product.price),
        asset_type: product.asset_type,
      });

      setProducts((prev) =>
        prev.map((p) => (p.item_id === product.item_id ? { ...p, status: nextStatus } : p))
      );
      showToast(
        nextStatus === 'published'
          ? `"${product.title}" publicado na vitrine!`
          : `"${product.title}" pausado em rascunho.`
      );
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast(error.message || 'Erro ao alterar status.');
    }
  };

  // Excluir Produto
  const handleDeleteProduct = async (product: Product) => {
    if (confirm(`Tem certeza que deseja excluir o produto "${product.title}"?`)) {
      try {
        await deleteProduct(product.item_id);
        setProducts((prev) => prev.filter((p) => p.item_id !== product.item_id));
        showToast(`"${product.title}" excluído com sucesso.`);
      } catch (err: unknown) {
        const error = err as { message?: string };
        showToast(error.message || 'Erro ao excluir produto.');
      }
    }
  };

  // Métricas
  const stats = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.status === 'published').length;
    const drafts = products.filter((p) => p.status === 'draft' || p.status === 'pending_review').length;
    const totalValue = products.reduce((acc, p) => acc + Number(p.price || 0), 0);

    return { total, published, drafts, totalValue };
  }, [products]);

  // Métricas de Vendas Realizadas
  const salesStats = useMemo(() => {
    const totalOrders = sales.length;
    const totalRobuxEarned = sales.reduce(
      (acc, s) => acc + Number(s.robux_at_purchase || s.product?.price || 0) * (s.quantity || 1),
      0
    );
    const totalItemsSold = sales.reduce((acc, s) => acc + (s.quantity || 1), 0);
    return { totalOrders, totalRobuxEarned, totalItemsSold };
  }, [sales]);

  // Filtragem
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        search.trim() === '' ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        (p.roblox_asset_id && p.roblox_asset_id.includes(search));

      const matchStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchCat = categoryFilter === 'all' || p.asset_type === categoryFilter;

      return matchSearch && matchStatus && matchCat;
    });
  }, [products, search, statusFilter, categoryFilter]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-400">
        <Loader2 className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col bg-mesh-pattern">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-indigo-500/40 text-indigo-200 text-xs font-semibold shadow-2xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">Painel do Criador & Gestão</span>
              <span className="text-[10px] text-indigo-400 block -mt-1 font-semibold uppercase tracking-wider">
                UGC Marketplace Roblox
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/client/home"
              className="text-xs text-zinc-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 hover:bg-zinc-800 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-indigo-400" />
              <span>Ver Loja Marketplace</span>
            </Link>

            <Link
              href="/admin/estoque"
              className="hidden sm:flex text-xs text-zinc-300 hover:text-white items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 hover:bg-zinc-800 transition-colors"
            >
              <Boxes className="w-3.5 h-3.5 text-emerald-400" />
              <span>Tela de Estoque</span>
            </Link>

            {/* Sino de Notificações de Venda com Contador e Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen((prev) => !prev)}
                className={`relative p-2 rounded-xl border transition-all cursor-pointer ${
                  unreadCount > 0
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
                title="Notificações de Vendas"
              >
                {unreadCount > 0 ? (
                  <BellRing className="w-4 h-4 text-amber-400 animate-bounce" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}

                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white font-black text-[9px] shadow-lg animate-pulse leading-none">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Popover de Notificações */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-white/10 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white">Notificações de Vendas</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                          {unreadCount} nova(s)
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-[11px] text-zinc-400 hover:text-indigo-400 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Marcar todas lidas</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto space-y-2 pr-1 divide-y divide-white/5">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-zinc-500 text-xs space-y-1">
                        <Bell className="w-6 h-6 mx-auto opacity-30 mb-1" />
                        <p>Nenhuma notificação de venda ainda.</p>
                        <p className="text-[10px] text-zinc-600">
                          Assim que um cliente comprar seus itens no catálogo, o aviso aparecerá aqui em tempo real!
                        </p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.notification_id}
                          className={`pt-2.5 pb-1 flex items-start justify-between gap-3 text-xs transition-colors rounded-xl px-2.5 ${
                            notif.is_read
                              ? 'opacity-70 bg-transparent'
                              : 'bg-indigo-500/10 border border-indigo-500/30'
                          }`}
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {!notif.is_read && (
                                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 animate-ping" />
                              )}
                              <span className="font-bold text-white truncate block">
                                {notif.title}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-300 leading-snug">
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-zinc-500 block">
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
                              className="p-1 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-white/5 cursor-pointer shrink-0"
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
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
              title="Encerrar Sessão"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner de Boas-Vindas */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Painel Central de Controle UGC</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Olá, {user?.username || 'Criador'}!
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Aqui você gerencia todo o ciclo de vida dos seus produtos 3D Roblox: cadastre novos
              lançamentos, altere preços e descrições, ajuste status de venda e monitore o catálogo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Novo Produto</span>
            </button>

            <Link
              href="/admin/estoque"
              className="px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900/80 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <Boxes className="w-4 h-4 text-indigo-400" />
              <span>Abrir Estoque</span>
            </Link>
          </div>
        </div>

        {/* Métricas do Dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">Total de Produtos</span>
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-black text-white">{stats.total}</div>
            <div className="text-[11px] text-zinc-500">Cadastrados no SQL Server</div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">Produtos Publicados</span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-black text-emerald-400">{stats.published}</div>
            <div className="text-[11px] text-zinc-500">Ativos no Marketplace</div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">Rascunhos / Em Análise</span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-black text-amber-300">{stats.drafts}</div>
            <div className="text-[11px] text-zinc-500">Pausados ou aguardando aprovação</div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">Valor do Portfólio</span>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white flex items-center gap-1.5">
              <RobuxIcon className="w-5 h-5 text-indigo-400" />
              <span>{stats.totalValue.toLocaleString('pt-BR')}</span>
            </div>
            <div className="text-[11px] text-zinc-500">Robux em catálogo</div>
          </div>
        </div>

        {/* =========================================================================
         * MÉTRICAS E PAINEL DE VENDAS REALIZADAS (NOTIFICAÇÕES DO COMPRADOR)
         * ========================================================================= */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <span>Desempenho de Vendas & Compras Recebidas</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Acompanhe em tempo real os clientes que compraram seus produtos UGC 3D Roblox.
              </p>
            </div>

            <button
              onClick={() => {
                loadNotifications();
                loadSales();
                showToast('Dados de vendas e notificações atualizados.');
              }}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="Atualizar vendas"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2 bg-gradient-to-br from-emerald-500/5 to-transparent">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-xs font-medium">Vendas Concluídas</span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black text-emerald-400">{salesStats.totalOrders}</div>
              <div className="text-[11px] text-zinc-500">Pedidos faturados no banco</div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2 bg-gradient-to-br from-indigo-500/5 to-transparent">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-xs font-medium">Faturamento em Robux</span>
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                  <RobuxIcon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black text-indigo-400 flex items-center gap-1.5">
                <RobuxIcon className="w-5 h-5" />
                <span>{salesStats.totalRobuxEarned.toLocaleString('pt-BR')}</span>
              </div>
              <div className="text-[11px] text-zinc-500">Robux recebidos das vendas</div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2 bg-gradient-to-br from-purple-500/5 to-transparent">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-xs font-medium">Itens UGC Entregues</span>
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                  <Package className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black text-purple-300">{salesStats.totalItemsSold}</div>
              <div className="text-[11px] text-zinc-500">Arquivos 3D e itens transferidos</div>
            </div>
          </div>

          {/* Lista de Vendas Recentes */}
          <div className="glass-card rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/60">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-white">Últimas Vendas Realizadas</span>
                {sales.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    {sales.length} venda(s)
                  </span>
                )}
              </div>
              <span className="text-[11px] text-zinc-500">
                Notificação instantânea para o criador
              </span>
            </div>

            {isLoadingSales ? (
              <div className="p-8 text-center text-zinc-400 flex items-center justify-center gap-2 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                <span>Carregando vendas do vendedor...</span>
              </div>
            ) : sales.length === 0 ? (
              <div className="p-8 text-center space-y-2 text-zinc-400">
                <ShoppingBag className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-xs font-semibold text-zinc-300">
                  Nenhuma venda concluída ainda para os seus produtos.
                </p>
                <p className="text-[11px] text-zinc-500 max-w-sm mx-auto">
                  Quando um comprador escolher seu item no marketplace e finalizar a compra, o pedido e a notificação aparecerão aqui imediatamente.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121217] text-zinc-400 border-b border-white/10 uppercase tracking-wider font-semibold text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Item Vendido</th>
                      <th className="py-3 px-4">Comprador</th>
                      <th className="py-3 px-4">Qtd.</th>
                      <th className="py-3 px-4">Preço (Robux)</th>
                      <th className="py-3 px-4">Data / Transação</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {sales.map((sale) => {
                      const product = sale.product;
                      const thumb = product
                        ? resolveFileUrl(product.image_front_url || product.thumbnail_url)
                        : null;
                      const buyerUsername = sale.order?.buyer?.username || 'Cliente Mercado';

                      return (
                        <tr key={sale.order_item_id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center p-1">
                              {thumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={thumb}
                                  alt={product?.title || 'Produto'}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Package className="w-4 h-4 text-zinc-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-white block truncate">
                                {product?.title || `Item #${sale.product_id}`}
                              </span>
                              <span className="text-[10px] text-zinc-500 block">
                                Categoria: {product?.asset_type || 'UGC'}
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 font-medium text-zinc-200">
                              <Users className="w-3 h-3 text-indigo-400" />
                              <span>@{buyerUsername}</span>
                            </span>
                          </td>

                          <td className="py-3 px-4 font-bold text-zinc-300">
                            {sale.quantity}x
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1 font-bold text-emerald-400">
                              <RobuxIcon className="w-3.5 h-3.5" />
                              <span>
                                {(
                                  Number(sale.robux_at_purchase || product?.price || 0) *
                                  (sale.quantity || 1)
                                ).toLocaleString('pt-BR')}{' '}
                                Robux
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-zinc-400 space-y-0.5">
                            <span className="block text-[11px]">
                              {sale.created_at
                                ? new Date(sale.created_at).toLocaleDateString('pt-BR')
                                : 'Hoje'}
                            </span>
                            <span className="block text-[10px] font-mono text-zinc-500">
                              TX: {sale.order?.transaction_code || `#${sale.order_id}`}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Concluída</span>
                            </span>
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

        {/* =========================================================================
         * SEÇÃO DE GESTÃO DE PRODUTOS: CADASTRAR E ALTERAR
         * ========================================================================= */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-400" />
                <span>Gerenciamento de Produtos do Catálogo</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Cadastre novos itens ou altere as informações de qualquer produto já existente.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadProducts}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Recarregar lista"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsCreateOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Cadastrar Produto</span>
              </button>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div className="glass-card rounded-2xl p-4 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Buscar produto ou Asset ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#121217] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#121217] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">Todos os Status</option>
                <option value="published">Publicados</option>
                <option value="draft">Rascunhos</option>
                <option value="pending_review">Em Análise</option>
                <option value="archived">Arquivados</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-[#121217] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">Todas Categorias</option>
                <option value="hat">Chapéus</option>
                <option value="shirt">Camisas</option>
                <option value="pants">Calças</option>
                <option value="accessory">Acessórios</option>
                <option value="gear">Equipamentos</option>
                <option value="other">Outros</option>
              </select>
            </div>
          </div>

          {/* Tabela de Produtos com Ações de Alterar e Excluir */}
          {isLoading ? (
            <div className="glass-card rounded-2xl p-10 border border-white/10 flex flex-col items-center justify-center text-zinc-400 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
              <span className="text-xs">Carregando catálogo de produtos...</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 border border-white/10 text-center space-y-3">
              <Package className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-xs text-zinc-400">Nenhum produto encontrado com os filtros atuais.</p>
              <button
                onClick={() => setIsCreateOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Cadastrar Primeiro Produto
              </button>
            </div>
          ) : (
            <div className="glass-card rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121217] text-zinc-400 border-b border-white/10 uppercase tracking-wider font-semibold text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Item & Miniatura</th>
                      <th className="py-3.5 px-4">Tipo</th>
                      <th className="py-3.5 px-4">Preço (Robux)</th>
                      <th className="py-3.5 px-4">Roblox Asset ID</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Visibilidade</th>
                      <th className="py-3.5 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredProducts.map((product) => {
                      const statusBadge = STATUS_BADGES[product.status] || STATUS_BADGES.draft;
                      const isPublished = product.status === 'published';

                      return (
                        <tr key={product.item_id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-4 flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center p-1 relative">
                              {product.thumbnail_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={resolveFileUrl(product.thumbnail_url)}
                                  alt={product.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Package className="w-5 h-5 text-zinc-600" />
                              )}
                              {product.model_3d_url && (
                                <span className="absolute bottom-0 right-0 px-1 rounded-tl bg-emerald-600 text-[8px] font-bold text-white uppercase">
                                  3D
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-white block truncate max-w-xs" title={product.title}>
                                {product.title}
                              </span>
                              <span className="text-[10px] text-zinc-500 font-mono">
                                ID #{product.item_id}
                                {product.model_3d_format ? ` • .${product.model_3d_format}` : ''}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/5 border border-white/10 text-zinc-300">
                              {ASSET_TYPE_LABELS[product.asset_type] || product.asset_type}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1 font-bold text-white">
                              <RobuxIcon className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{Number(product.price).toLocaleString('pt-BR')}</span>
                            </div>
                            <span className="text-[10px] text-zinc-500">
                              R$ {Number(product.price).toFixed(2)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-mono text-zinc-400">
                            {product.roblox_asset_id || <span className="text-zinc-600">—</span>}
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                            >
                              {statusBadge.label}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleToggleStatus(product)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                isPublished
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20'
                                  : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700'
                              }`}
                              title="Clique para alternar visibilidade"
                            >
                              {isPublished ? (
                                <>
                                  <Eye className="w-3 h-3" />
                                  <span>Ativo</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>Pausado</span>
                                </>
                              )}
                            </button>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {/* Botão de ALTERAR PRODUTO */}
                              <button
                                onClick={() => setEditingProduct(product)}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                title="Alterar / Editar Produto"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Alterar</span>
                              </button>

                              {/* Botão de EXCLUIR PRODUTO */}
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                title="Excluir Produto"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Atalhos Rápidos para Outros Módulos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <Link
            href="/admin/estoque"
            className="glass-card rounded-2xl p-5 border border-white/10 hover:border-indigo-500/40 transition-all group"
          >
            <div className="flex items-center gap-3 text-indigo-400 mb-2">
              <Boxes className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <h3 className="text-sm font-bold text-white">Tela de Estoque & Inventário</h3>
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              Visão focada em volumes, ajustes de preço em tempo real e controle de disponibilidade.
            </p>
            <span className="text-xs text-indigo-400 font-semibold inline-flex items-center gap-1">
              <span>Abrir Estoque</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            href="/admin/categorias"
            className="glass-card rounded-2xl p-5 border border-white/10 hover:border-emerald-500/40 transition-all group"
          >
            <div className="flex items-center gap-3 text-emerald-400 mb-2">
              <Tags className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <h3 className="text-sm font-bold text-white">Gestão de Categorias</h3>
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              Cadastre e organize as categorias de itens (Chapéus, Camisas, Calças, Gear).
            </p>
            <span className="text-xs text-emerald-400 font-semibold inline-flex items-center gap-1">
              <span>Gerenciar Categorias</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </Link>

          <a
            href="http://localhost:3333/docs"
            target="_blank"
            rel="noreferrer"
            className="glass-card rounded-2xl p-5 border border-white/10 hover:border-amber-500/40 transition-all group"
          >
            <div className="flex items-center gap-3 text-amber-400 mb-2">
              <Gamepad2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <h3 className="text-sm font-bold text-white">Documentação Swagger Fastify</h3>
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              Explore os schemas OpenAPI, testes de rotas HTTP e endpoints da API.
            </p>
            <span className="text-xs text-amber-400 font-semibold inline-flex items-center gap-1">
              <span>Abrir Swagger UI (/docs)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>
        </div>
      </main>

      {/* Modal de Criação / Cadastro de Produto */}
      {isCreateOpen && (
        <ProductFormModal
          onClose={() => setIsCreateOpen(false)}
          onSuccess={(newProduct) => {
            setProducts((prev) => [newProduct, ...prev]);
            setIsCreateOpen(false);
            showToast(`"${newProduct.title}" cadastrado com sucesso!`);
          }}
        />
      )}

      {/* Modal de Alteração / Edição de Produto */}
      {editingProduct && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSuccess={(updated) => {
            setProducts((prev) =>
              prev.map((p) => (p.item_id === updated.item_id ? updated : p))
            );
            setEditingProduct(null);
            showToast(`"${updated.title}" alterado com sucesso!`);
          }}
        />
      )}
    </div>
  );
}
