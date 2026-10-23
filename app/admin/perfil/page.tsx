'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  User,
  Mail,
  Shield,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Gamepad2,
  ShoppingBag,
  CheckCircle2,
  TrendingUp,
  Package,
  Search,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Loader2,
  Boxes,
  ShieldCheck,
  Clock,
  Users,
  Edit,
  Save,
  X,
  CreditCard,
  Image as ImageIcon,
  Flame,
  Filter,
  Building2,
  Landmark,
  FileText,
  Percent,
  Wallet,
  AlertCircle,
  DollarSign,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  OrderItem,
  getSellerSales,
  updateProfile,
  resolveFileUrl,
  createStripeConnectAccount,
  getStripeConnectStatus,
  syncStripeConnectStatus,
  disconnectStripeConnectAccount,
  IStripeConnectStatusData,
} from '@/lib/api';
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';
import { SellerSalesCharts } from '@/components/seller/seller-sales-charts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

// Ícone oficial Robux estilizado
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

export default function AdminProfilePage() {
  const { user } = useAuth();

  const [sales, setSales] = useState<OrderItem[]>([]);
  const [isLoadingSales, setIsLoadingSales] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<'all' | '7days' | '30days'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [copiedTx, setCopiedTx] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estados de Edição do Perfil de Vendedor e Dados Bancários
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [editBio, setEditBio] = useState(
    user?.bio || 'Criador oficial de itens 3D e acessórios exclusivos para avatares Roblox.'
  );
  const [editBannerUrl, setEditBannerUrl] = useState(user?.banner_url || '');
  const [editAvatarUrl, setEditAvatarUrl] = useState(user?.avatar_url || '');
  const [editRobloxProfile, setEditRobloxProfile] = useState(user?.roblox_profile_url || '');

  // Dados de Recebimento do Creator
  const [editPixKey, setEditPixKey] = useState(user?.pix_key || '');
  const [editBankName, setEditBankName] = useState(user?.bank_name || '');
  const [editBankAgency, setEditBankAgency] = useState(user?.bank_agency || '');
  const [editBankAccount, setEditBankAccount] = useState(user?.bank_account || '');
  const [editBankAccountType, setEditBankAccountType] = useState(
    user?.bank_account_type || 'corrente'
  );
  const [editBankHolderName, setEditBankHolderName] = useState(user?.bank_holder_name || '');
  const [editBankHolderDocument, setEditBankHolderDocument] = useState(
    user?.bank_holder_document || ''
  );

  // Stripe Connect
  const [stripeStatus, setStripeStatus] = useState<IStripeConnectStatusData>({
    hasAccount: Boolean(user?.stripe_account_id),
    accountId: user?.stripe_account_id || null,
    status: user?.stripe_account_status || 'unconfigured',
    transfersEnabled: user?.stripe_account_status === 'active',
    payoutsEnabled: user?.stripe_account_status === 'active',
    chargesEnabled: user?.stripe_account_status === 'active',
  });
  const [isConnectingStripe, setIsConnectingStripe] = useState(false);
  const [isSyncingStripe, setIsSyncingStripe] = useState(false);
  const [isDisconnectingStripe, setIsDisconnectingStripe] = useState(false);
  const [stripeConnectError, setStripeConnectError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (user.bio) setEditBio(user.bio);
      if (user.banner_url) setEditBannerUrl(user.banner_url);
      if (user.avatar_url) setEditAvatarUrl(user.avatar_url);
      if (user.roblox_profile_url) setEditRobloxProfile(user.roblox_profile_url);
      if (user.pix_key) setEditPixKey(user.pix_key);
      if (user.bank_name) setEditBankName(user.bank_name);
      if (user.bank_agency) setEditBankAgency(user.bank_agency);
      if (user.bank_account) setEditBankAccount(user.bank_account);
      if (user.bank_account_type) setEditBankAccountType(user.bank_account_type);
      if (user.bank_holder_name) setEditBankHolderName(user.bank_holder_name);
      if (user.bank_holder_document) setEditBankHolderDocument(user.bank_holder_document);
    }
  }, [user]);

  // Carrega status da conta Stripe Connect
  const loadStripeStatus = useCallback(async () => {
    try {
      const res = await getStripeConnectStatus();
      if (res.data) {
        setStripeStatus(res.data);
      }
    } catch { }
  }, []);

  const handleSyncStripe = async () => {
    setIsSyncingStripe(true);
    setStripeConnectError(null);
    try {
      const res = await syncStripeConnectStatus();
      if (res.data) {
        setStripeStatus(res.data);
        showToast('Conta Stripe sincronizada e ativada com sucesso!');
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      const msg = e.message || 'Erro ao sincronizar com Stripe.';
      setStripeConnectError(msg);
      showToast(msg);
    } finally {
      setIsSyncingStripe(false);
    }
  };

  const handleDisconnectStripe = async () => {
    if (
      !confirm(
        'Deseja realmente desconectar esta conta Stripe Connect? Isso permitirá gerar uma nova conta de testes do zero caso a atual esteja restrita.'
      )
    ) {
      return;
    }
    setIsDisconnectingStripe(true);
    setStripeConnectError(null);
    try {
      await disconnectStripeConnectAccount();
      setStripeStatus({
        hasAccount: false,
        status: 'unconfigured',
        payoutsEnabled: false,
        chargesEnabled: false,
      });
      showToast('Conta Stripe desconectada com sucesso! Você já pode vincular uma nova.');
    } catch (err: unknown) {
      const e = err as { message?: string };
      const msg = e.message || 'Erro ao desconectar conta Stripe.';
      setStripeConnectError(msg);
      showToast(msg);
    } finally {
      setIsDisconnectingStripe(false);
    }
  };

  useEffect(() => {
    loadStripeStatus();

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('stripe_success') === 'true') {
        showToast('Retorno da Stripe detectado! Validando conta...');
        window.history.replaceState({}, '', '/admin/perfil');
        syncStripeConnectStatus()
          .then((res) => {
            if (res.data) {
              setStripeStatus(res.data);
              showToast('Conta Stripe Connect ativada com sucesso!');
            }
          })
          .catch(() => {
            loadStripeStatus();
          });
      }
    }
  }, [loadStripeStatus]);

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

  // Carrega vendas do criador
  const loadSales = useCallback(async () => {
    setIsLoadingSales(true);
    try {
      const res = await getSellerSales();
      if (res && res.data && Array.isArray(res.data)) {
        setSales(res.data);
      } else {
        const localOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        if (Array.isArray(localOrders) && localOrders.length > 0) {
          const items: OrderItem[] = [];
          localOrders.forEach((o: any) => {
            if (Array.isArray(o.items)) {
              o.items.forEach((it: any) => {
                const gross = Number(it.price_at_purchase || it.product?.price || 0) * (it.quantity || 1);
                const fee = Math.round(gross * 0.025 * 100) / 100;
                items.push({
                  order_item_id: it.order_item_id || Math.random(),
                  order_id: o.order_id || 1,
                  product_id: it.product_id,
                  seller_id: it.seller_id || user?.user_id,
                  quantity: it.quantity || 1,
                  price_at_purchase: it.price_at_purchase || it.product?.price || 0,
                  robux_at_purchase: it.robux_at_purchase || it.product?.price || 0,
                  platform_fee: fee,
                  seller_amount: gross - fee,
                  created_at: o.created_at || new Date().toISOString(),
                  product: it.product,
                  seller: it.seller,
                  order: {
                    order_id: o.order_id || 1,
                    transaction_code: o.transaction_code || 'TX-LOCAL',
                    buyer: o.buyer || {
                      user_id: 1,
                      username: 'Comprador Roblox',
                      email: 'comprador@roblox.com',
                    },
                  },
                });
              });
            }
          });
          setSales(items);
        } else {
          setSales([]);
        }
      }
    } catch {
      setSales([]);
    } finally {
      setIsLoadingSales(false);
    }
  }, [user]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  // Salvar perfil e dados de recebimento
  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      await updateProfile({
        bio: editBio,
        banner_url: editBannerUrl,
        avatar_url: editAvatarUrl,
        roblox_profile_url: editRobloxProfile,
        pix_key: editPixKey,
        bank_name: editBankName,
        bank_agency: editBankAgency,
        bank_account: editBankAccount,
        bank_account_type: editBankAccountType,
        bank_holder_name: editBankHolderName,
        bank_holder_document: editBankHolderDocument,
      });

      showToast('Dados cadastrais e conta de repasse salvos com sucesso!');
      setIsEditingProfile(false);
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast(error.message || 'Erro ao atualizar dados bancários.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Conectar com Stripe Connect
  const handleConnectStripe = async () => {
    setIsConnectingStripe(true);
    setStripeConnectError(null);
    try {
      const res = await createStripeConnectAccount();
      if (res.data?.onboardingUrl) {
        window.location.href = res.data.onboardingUrl;
      } else {
        showToast('Link do Stripe Connect não retornado.');
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      const msg = e.message || 'Erro ao iniciar conexão com Stripe Connect.';
      setStripeConnectError(msg);
      showToast(msg);
    } finally {
      setIsConnectingStripe(false);
    }
  };

  // Cálculos financeiros com divisão de 2,5% Plataforma e 97,5% Criador
  const stats = useMemo(() => {
    const totalOrders = new Set(sales.map((s) => s.order_id)).size;
    const totalItems = sales.reduce((acc, it) => acc + (it.quantity || 1), 0);
    const totalGrossBRL = sales.reduce(
      (acc, it) => acc + Number(it.price_at_purchase || it.product?.price || 0) * (it.quantity || 1),
      0
    );
    const totalPlatformFee = Math.round(totalGrossBRL * 0.025 * 100) / 100; // 2,5% retido
    const totalNetCreatorBRL = Math.round((totalGrossBRL - totalPlatformFee) * 100) / 100; // 97,5% líquido
    const totalRobux = brlToRobux(totalGrossBRL);
    const avgTicketBRL = totalOrders > 0 ? totalGrossBRL / totalOrders : 0;

    return {
      totalOrders,
      totalItems,
      totalGrossBRL,
      totalPlatformFee,
      totalNetCreatorBRL,
      totalRobux,
      avgTicketBRL,
    };
  }, [sales]);

  // Produtos mais vendidos
  const bestSellers = useMemo(() => {
    const map = new Map<number, {
      productId: number;
      title: string;
      thumbnailUrl?: string | null;
      assetType?: string;
      price?: number;
      totalQuantity: number;
      totalRevenue: number;
      totalRobux: number;
      orderCount: number;
      percentage: number;
      product?: any;
    }>();

    sales.forEach((item) => {
      const pid = item.product_id;
      const qty = item.quantity || 1;
      const gross = Number(item.price_at_purchase || item.product?.price || 0) * qty;
      const robux = brlToRobux(gross);

      const existing = map.get(pid);
      if (existing) {
        existing.totalQuantity += qty;
        existing.totalRevenue += gross;
        existing.totalRobux += robux;
        existing.orderCount += 1;
      } else {
        const prod = item.product;
        map.set(pid, {
          productId: pid,
          title: prod?.title || `Item #${pid}`,
          thumbnailUrl: prod?.thumbnail_url || (prod as any)?.image_front_url || null,
          assetType: prod?.asset_type || 'accessory',
          price: Number(item.price_at_purchase || prod?.price || 0),
          totalQuantity: qty,
          totalRevenue: gross,
          totalRobux: robux,
          orderCount: 1,
          percentage: 0,
          product: prod,
        });
      }
    });

    const list = Array.from(map.values());
    const totalUnits = list.reduce((acc, it) => acc + it.totalQuantity, 0);
    list.forEach((it) => {
      it.percentage = totalUnits > 0 ? Math.round((it.totalQuantity / totalUnits) * 100) : 0;
    });

    return list.sort((a, b) => b.totalQuantity - a.totalQuantity);
  }, [sales]);

  // Filtro de vendas
  const filteredSales = useMemo(() => {
    return sales.filter((item) => {
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const titleMatch = item.product?.title?.toLowerCase().includes(query);
        const buyerMatch = item.order?.buyer?.username?.toLowerCase().includes(query);
        const txMatch = item.order?.transaction_code?.toLowerCase().includes(query);
        if (!titleMatch && !buyerMatch && !txMatch) return false;
      }

      if (categoryFilter !== 'all') {
        const type = item.product?.asset_type?.toLowerCase();
        if (type !== categoryFilter.toLowerCase()) return false;
      }

      if (periodFilter === 'all') return true;

      const date = item.created_at ? new Date(item.created_at) : new Date();
      const now = new Date();
      const diffDays = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);

      if (periodFilter === '7days') return diffDays <= 7;
      if (periodFilter === '30days') return diffDays <= 30;

      return true;
    });
  }, [sales, searchTerm, periodFilter, categoryFilter]);

  const hasPayoutAccountConfigured = Boolean(
    editPixKey || editBankAccount || stripeStatus.hasAccount
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col p-4 sm:p-8 font-sans antialiased">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-white border border-indigo-200 text-indigo-800 text-xs font-bold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto w-full space-y-8">
        {/* Topo / Navegação de Retorno */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                  Perfil do Vendedor & Repasses Financeiros
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verificado
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Cadastre sua conta bancária, chave PIX ou Stripe Connect para receber seus pagamentos (97,5% líquido).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-indigo-600 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Painel Geral</span>
            </Link>

            <Link
              href="/client/home"
              className="flex items-center gap-2 text-xs font-semibold text-indigo-700 hover:text-white px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-600 transition-colors shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Ver Vitrine</span>
            </Link>
          </div>
        </div>

        {/* =========================================================================
         * BANNER DE REGRA DO SISTEMA: DIVISÃO DE 2,5% PLATAFORMA E 97,5% CRIADOR
         * ========================================================================= */}
        <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border border-indigo-700/50">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-black uppercase tracking-wider">
              <Percent className="w-3.5 h-3.5" />
              <span>Regra Fixa da Plataforma</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Divisão de Pagamentos: 97,5% Criador / 2,5% Plataforma
            </h2>
            <p className="text-xs text-indigo-200 leading-relaxed">
              Em cada venda realizada no marketplace UGC, você recebe <strong>97,5% líquido</strong> do valor diretamente na sua conta cadastrada (Stripe Connect, PIX ou Banco). A plataforma retém uma taxa fixa de apenas <strong>2,5%</strong> para custeio operacional e infraestrutura.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
            <button
              onClick={() => setIsEditingProfile(true)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-indigo-950 text-xs font-black transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-indigo-600" />
              <span>Configurar Conta de Recebimento</span>
            </button>
          </div>
        </div>

        {/* Card Principal: Perfil do Vendedor com Capa e Bio */}
        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs relative">
          {/* Capa do Vendedor */}
          <div className="h-32 sm:h-44 w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 relative overflow-hidden">
            {editBannerUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={editBannerUrl}
                alt="Banner do Vendedor"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full opacity-20 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
            )}

            <button
              onClick={() => setIsEditingProfile(true)}
              className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white text-slate-800 text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5 text-indigo-600" />
              <span>Editar Perfil & Repasses</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 pt-0 relative">
            <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6 -mt-12 sm:-mt-14 mb-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
                {/* Avatar */}
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-4xl font-extrabold shadow-lg shrink-0 overflow-hidden ring-4 ring-white">
                  {editAvatarUrl || user?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={editAvatarUrl || user?.avatar_url || ''}
                      alt={user?.username || 'Vendedor'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{user?.username?.[0]?.toUpperCase() || 'V'}</span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <h2 className="text-2xl font-black text-slate-900">{user?.username || 'Vendedor UGC'}</h2>
                    <span className="px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200">
                      {user?.role === 'creator'
                        ? 'Criador UGC / Vendedor'
                        : user?.role === 'admin'
                          ? 'Administrador'
                          : 'Comprador'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Loja Ativa
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                    {editBio}
                  </p>
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href="/admin/produtos"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Novo Produto 3D</span>
                </Link>

                <Link
                  href="/admin/estoque"
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Boxes className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Estoque</span>
                </Link>
              </div>
            </div>

            {/* Metadados do Vendedor (Dados Bancários, Chave PIX, Stripe Connect) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-slate-100 text-xs text-slate-600">
              {/* Card PIX */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Chave PIX de Recebimento</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {editPixKey || 'Não cadastrada'}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-semibold block">Repasse de 97,5%</span>
                </div>
              </div>

              {/* Card Dados Bancários */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Conta Bancária (TED/DOC)</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {editBankName ? `${editBankName} • Ag: ${editBankAgency || '0001'} CC: ${editBankAccount}` : 'Não cadastrada'}
                  </span>
                  {editBankHolderName && (
                    <span className="text-[10px] text-slate-500 block truncate">
                      Titular: {editBankHolderName}
                    </span>
                  )}
                </div>
              </div>

              {/* Card Stripe Connect */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Stripe Connect</span>
                    <span className="font-bold text-slate-900 truncate block">
                      {stripeStatus.hasAccount
                        ? stripeStatus.status === 'active'
                          ? 'Conectada & Pronta'
                          : 'Pendente no Stripe'
                        : 'Não vinculada'}
                    </span>
                    <span className="text-[10px] text-purple-600 font-semibold block">
                      Repasses Automáticos
                    </span>
                  </div>
                </div>

                {!stripeStatus.hasAccount || stripeStatus.status !== 'active' ? (
                  <button
                    onClick={handleConnectStripe}
                    disabled={isConnectingStripe}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isConnectingStripe ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      'Conectar'
                    )}
                  </button>
                ) : (
                  <span className="p-1 rounded-full bg-emerald-100 text-emerald-700">
                    <Check className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
         * CARD DE CONEXÃO STRIPE CONNECT & RECEBIMENTO DE VENDAS (97,5% LÍQUIDO)
         * ========================================================================= */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-black text-slate-900">
                    Conta Stripe Connect do Vendedor
                  </h3>
                  {stripeStatus.hasAccount && (stripeStatus.status === 'active' || stripeStatus.transfersEnabled) ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Conectada & Pronta
                    </span>
                  ) : stripeStatus.hasAccount && stripeStatus.status === 'restricted' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 text-rose-600" />
                      Restrita na Stripe (Ação Necessária)
                    </span>
                  ) : stripeStatus.hasAccount ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Pendente de Conclusão
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-wider">
                      Não Vinculada
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Receba automaticamente <strong>97,5% líquido</strong> de cada venda feita no cartão de crédito via Stripe. A taxa de 2,5% é retida pela plataforma.
                </p>

                {stripeStatus.hasAccount && stripeStatus.status === 'restricted' && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                    <div className="flex-1 space-y-1">
                      <p className="font-bold">
                        A conta de testes está restrita na Stripe para transferências automáticas.
                      </p>
                      {stripeStatus.requirementsDetails && (
                        <p className="text-[11px] text-amber-800 font-mono">
                          {stripeStatus.requirementsDetails}
                        </p>
                      )}
                      <p className="text-[11px] text-amber-700">
                        💡 <strong>Como resolver rapidamente:</strong> Clique em <strong>&quot;Desconectar Conta&quot;</strong>, depois clique em <strong>&quot;Conectar Conta Stripe&quot;</strong> e, na tela da Stripe, clique no topo em <strong>&quot;Skip this form&quot; (Ignorar este formulário)</strong> para criar uma conta 100% pronta e ativa.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              {/* Botão de Conexão Oficial Stripe */}
              <button
                type="button"
                onClick={handleConnectStripe}
                disabled={isConnectingStripe}
                className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isConnectingStripe ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Conectando com Stripe...</span>
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-4 h-4" />
                    <span>
                      {stripeStatus.hasAccount
                        ? 'Revisar Onboarding no Stripe'
                        : 'Conectar Conta Stripe (1 Clique)'}
                    </span>
                  </>
                )}
              </button>

              {/* Botão de Sincronização / Atualização de Status */}
              <button
                type="button"
                onClick={handleSyncStripe}
                disabled={isSyncingStripe}
                className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                title="Sincroniza o status com a API do Stripe"
              >
                {isSyncingStripe ? (
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                ) : (
                  <RefreshCw className="w-4 h-4 text-purple-600" />
                )}
                <span>Sincronizar Status</span>
              </button>

              {/* Botão Desconectar / Trocar de Conta */}
              {stripeStatus.hasAccount && (
                <button
                  type="button"
                  onClick={handleDisconnectStripe}
                  disabled={isDisconnectingStripe}
                  className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  title="Desconecta a conta atual para vincular uma nova conta Stripe de teste"
                >
                  {isDisconnectingStripe ? (
                    <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                  ) : (
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  )}
                  <span>Desconectar Conta</span>
                </button>
              )}
            </div>
          </div>

          {/* Status Detalhado & Explicação de Repasses */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-100 flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-purple-700">Identificação Stripe</span>
                <Building2 className="w-4 h-4 text-purple-500" />
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-slate-800 block truncate">
                  {stripeStatus.accountId || 'Conta ainda não gerada'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {stripeStatus.hasAccount ? 'ID de conta conectada cadastrada' : 'Será criada ao conectar'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-emerald-700">Repasse Criador (Você)</span>
                <Percent className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <span className="text-xl font-black text-emerald-900 block">97,5%</span>
                <span className="text-[11px] text-emerald-700">
                  Transferido direto para seu saldo Stripe
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-indigo-700">Taxa da Plataforma</span>
                <ShieldCheck className="w-4 h-4 text-indigo-500" />
              </div>
              <div>
                <span className="text-xl font-black text-indigo-900 block">2,5%</span>
                <span className="text-[11px] text-indigo-700">
                  Retido direto na conta principal Stripe
                </span>
              </div>
            </div>
          </div>

          {/* Alerta explicativo se o Connect não estiver ativado no painel da Stripe */}
          {stripeConnectError && (
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2.5 animate-in fade-in duration-200">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-sm text-amber-900 block">
                    Ativação do Stripe Connect Necessária no Painel Stripe
                  </span>
                  <p className="leading-relaxed text-amber-800">
                    {stripeConnectError}
                  </p>
                </div>
              </div>
              <div className="pl-7 pt-1 flex flex-wrap items-center gap-2">
                {stripeConnectError?.includes('platform-profile') || stripeConnectError?.includes('perdas') || stripeConnectError?.includes('losses') ? (
                  <a
                    href="https://dashboard.stripe.com/settings/connect/platform-profile"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors shadow-xs"
                  >
                    <span>Abrir Perfil da Plataforma na Stripe (Salvar Responsabilidade)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <a
                    href="https://dashboard.stripe.com/test/connect"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors shadow-xs"
                  >
                    <span>Ativar Connect no Dashboard da Stripe (10 segundos)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleSyncStripe}
                  className="px-3.5 py-2 rounded-xl border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-bold text-xs transition-colors cursor-pointer"
                >
                  Tentar Novamente
                </button>
              </div>
            </div>
          )}

          {/* Instruções para Concluir o Formulário em Modo de Teste */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <span className="font-bold block">💡 Como preencher o formulário da Stripe em Modo de Teste:</span>
              <p className="leading-relaxed text-amber-800">
                Como a Stripe Brasil não exibe o botão de pular nesta etapa, você pode preencher rapidamente com dados simulados:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-amber-800 text-[11px] leading-relaxed">
                <li><strong>Tipo de empresa:</strong> Deixe como <em>Pessoa Física</em>, marque a caixinha de confirmação e clique em <strong>Continuar</strong>.</li>
                <li><strong>Dados Pessoais:</strong> Preencha nome, data de nascimento (+18) e qualquer CPF ou gerador de CPF de teste.</li>
                <li><strong>Pessoa Politicamente Exposta (PEP):</strong> Marque impreterivelmente <strong>&quot;Não&quot;</strong> para a conta não entrar em análise manual.</li>
                <li><strong>Conta Bancária:</strong> Coloque qualquer agência e conta (ex: Banco do Brasil 001, Agência 0001, Conta 12345-6).</li>
              </ol>
              <p className="text-[11px] text-amber-700 pt-0.5">
                Assim que finalizar, você retornará para cá e a conta estará 100% ativa para repasses automáticos!
              </p>
            </div>
          </div>
        </div>

        {/* =========================================================================
         * GUIA PASSO A PASSO: COMO TESTAR O FLUXO COMPLETO COM 2 CONTAS
         * ========================================================================= */}
        <div className="rounded-3xl border border-indigo-200 bg-gradient-to-b from-indigo-50/40 via-white to-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-indigo-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-md shadow-indigo-600/20">
                🧪
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  Como Testar: Vendedor Anuncia ➔ Cliente Compra ➔ Plataforma Ganha Taxa
                </h3>
                <p className="text-xs text-slate-500">
                  Siga este roteiro com <strong>2 contas diferentes</strong> para validar a divisão automática de pagamentos na Stripe.
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold uppercase tracking-wider">
              Modo Teste Oficial Stripe
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Passo 1 */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-black flex items-center justify-center text-xs">
                  1
                </span>
                <span className="text-[10px] font-bold uppercase text-indigo-600">Conta 1: Vendedor</span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Anunciar Produto 3D</h4>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Com a conta Stripe conectada acima, acesse a aba <strong>&quot;Novo Produto 3D&quot;</strong> e publique um produto com preço definido (ex: <strong>R$ 50,00</strong>).
              </p>
              <Link
                href="/admin/produtos"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 pt-1"
              >
                <span>Ir para Cadastro de Produto</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Passo 2 */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-black flex items-center justify-center text-xs">
                  2
                </span>
                <span className="text-[10px] font-bold uppercase text-purple-600">Conta 2: Cliente</span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Comprar na Vitrine</h4>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                Abra uma <strong>janela anônima</strong> do navegador. Crie uma nova conta com perfil <strong>&quot;Comprador&quot;</strong>, encontre o item anunciado e coloque no carrinho.
              </p>
              <Link
                href="/auth/register"
                target="_blank"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-purple-600 hover:text-purple-800 pt-1"
              >
                <span>Cadastrar Comprador (Aba Anônima)</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {/* Passo 3 */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-black flex items-center justify-center text-xs">
                  3
                </span>
                <span className="text-[10px] font-bold uppercase text-emerald-600">Stripe Checkout</span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Pagar com Cartão Teste</h4>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                No carrinho, clique em <strong>&quot;Pagar com Stripe&quot;</strong>. Na tela segura da Stripe, preencha:
              </p>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-800 space-y-0.5">
                <div>Cartão: <strong>4242 4242 4242 4242</strong></div>
                <div>Validade: <strong>12/28</strong> | CVC: <strong>123</strong></div>
              </div>
            </div>

            {/* Passo 4 */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2.5 relative">
              <div className="flex items-center justify-between">
                <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-black flex items-center justify-center text-xs">
                  4
                </span>
                <span className="text-[10px] font-bold uppercase text-emerald-600">Divisão Confirmada</span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Conferir Taxa na Stripe</h4>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                A Stripe processa a cobrança dividindo:
              </p>
              <ul className="space-y-1 text-[11px] text-slate-700">
                <li className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                  <span>•</span>
                  <span><strong>Plataforma ganha: 2,5%</strong> (Application Fee retido na conta master Stripe)</span>
                </li>
                <li className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span>•</span>
                  <span><strong>Vendedor ganha: 97,5%</strong> (Transferência para a conta conectada)</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Modal de Cadastro de Conta para Receber e Perfil */}
        {isEditingProfile && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">
                      Cadastro de Conta para Receber Pagamentos
                    </h3>
                    <p className="text-xs text-slate-500">
                      Configure onde você deseja receber seus repasses de 97,5% das vendas
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsEditingProfile(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Alerta de Divisão de 2,5% */}
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-start gap-2.5">
                <Percent className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Taxa Fixada no Sistema: 2,5%</strong> retido pela plataforma sobre o valor bruto das vendas. Os <strong>97,5% líquidos</strong> serão repassados diretamente à conta configurada abaixo.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                {/* SEÇÃO 1: CHAVE PIX */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    <span>Opção 1: Recebimento Instantâneo via PIX</span>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Chave PIX do Criador (CPF, CNPJ, E-mail, Telefone ou Aleatória)
                    </label>
                    <input
                      type="text"
                      value={editPixKey}
                      onChange={(e) => setEditPixKey(e.target.value)}
                      placeholder="Ex: seu-email@pix.com.br ou 123.456.789-00"
                      className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                    />
                  </div>
                </div>

                {/* SEÇÃO 2: DADOS BANCÁRIOS TRADICIONAIS */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <Landmark className="w-4 h-4 text-indigo-600" />
                    <span>Opção 2: Conta Bancária Tradicional (TED / Transferência)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Nome do Banco</label>
                      <input
                        type="text"
                        value={editBankName}
                        onChange={(e) => setEditBankName(e.target.value)}
                        placeholder="Ex: Nubank, Itaú, Bradesco, Inter, Santander..."
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Tipo de Conta</label>
                      <select
                        value={editBankAccountType}
                        onChange={(e) => setEditBankAccountType(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      >
                        <option value="corrente">Conta Corrente</option>
                        <option value="poupanca">Conta Poupança</option>
                        <option value="pagamento">Conta de Pagamento</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Agência</label>
                      <input
                        type="text"
                        value={editBankAgency}
                        onChange={(e) => setEditBankAgency(e.target.value)}
                        placeholder="Ex: 0001"
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Número da Conta (com dígito)</label>
                      <input
                        type="text"
                        value={editBankAccount}
                        onChange={(e) => setEditBankAccount(e.target.value)}
                        placeholder="Ex: 1234567-8"
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Nome Completo do Titular</label>
                      <input
                        type="text"
                        value={editBankHolderName}
                        onChange={(e) => setEditBankHolderName(e.target.value)}
                        placeholder="Nome idêntico ao cadastrado no banco"
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">CPF ou CNPJ do Titular</label>
                      <input
                        type="text"
                        value={editBankHolderDocument}
                        onChange={(e) => setEditBankHolderDocument(e.target.value)}
                        placeholder="000.000.000-00"
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* SEÇÃO 3: STRIPE CONNECT EXPRESS */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                      <Building2 className="w-4 h-4 text-purple-600" />
                      <span>Opção 3: Conexão Direta Stripe Connect</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 text-purple-700">
                      Automático
                    </span>
                  </div>

                  <p className="text-slate-500 leading-relaxed text-[11px]">
                    Conecte sua conta Stripe para receber transferências automáticas das vendas com cartão de crédito, com 97,5% transferido e a taxa de 2,5% descontada automaticamente.
                  </p>

                  <button
                    type="button"
                    onClick={handleConnectStripe}
                    disabled={isConnectingStripe}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isConnectingStripe ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Abrindo Onboarding Oficial Stripe...</span>
                      </>
                    ) : (
                      <>
                        <Building2 className="w-4 h-4" />
                        <span>
                          {stripeStatus.hasAccount
                            ? 'Atualizar Dados da Conta Stripe Connect'
                            : 'Iniciar Conexão com Stripe Connect'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* SEÇÃO 4: DADOS DA LOJA */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="font-bold text-slate-900 text-sm">Identidade da Loja no Marketplace</div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Biografia / Descrição da Loja
                    </label>
                    <textarea
                      rows={2}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder="Descreva seu trabalho e os modelos que você cria..."
                      className="w-full rounded-xl border border-slate-300 p-2 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">URL do Banner</label>
                      <input
                        type="text"
                        value={editBannerUrl}
                        onChange={(e) => setEditBannerUrl(e.target.value)}
                        placeholder="https://exemplo.com/banner.jpg"
                        className="w-full rounded-xl border border-slate-300 p-2 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">URL do Avatar</label>
                      <input
                        type="text"
                        value={editAvatarUrl}
                        onChange={(e) => setEditAvatarUrl(e.target.value)}
                        placeholder="https://exemplo.com/avatar.jpg"
                        className="w-full rounded-xl border border-slate-300 p-2 text-slate-900 focus:outline-none focus:border-indigo-600 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 transition-colors cursor-pointer text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={isSavingProfile}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs disabled:opacity-50"
                >
                  {isSavingProfile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Salvar Dados de Recebimento</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
         * SEÇÃO DE VENDAS DO VENDEDOR (KPIS & MÉTRICAS COM DIVISÃO DE 2,5%)
         * ========================================================================= */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                <span>Extrato Financeiro & Vendas do Criador</span>
              </h2>
              <p className="text-xs text-slate-500">
                Acompanhe o faturamento bruto, a taxa retida pela plataforma (2,5%) e o seu saldo líquido a receber (97,5%).
              </p>
            </div>

            <button
              onClick={() => {
                loadSales();
                showToast('Vendas sincronizadas com o banco de dados!');
              }}
              disabled={isLoadingSales}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
              title="Atualizar dados de vendas"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingSales ? 'animate-spin text-indigo-600' : 'text-indigo-600'}`} />
              <span>Sincronizar Vendas</span>
            </button>
          </div>


          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-semibold text-slate-500">Faturamento Bruto (100%)</span>
                <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                  <DollarSign className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {formatBRL(stats.totalGrossBRL)}
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-1 font-medium">
                  <RobuxIcon className="w-3.5 h-3.5 text-indigo-600" />
                  <span>≈ {formatRobux(stats.totalRobux)} gerados</span>
                </div>
              </CardContent>
            </Card>

            {/* 2. Taxa da Plataforma Fixada (2,5%) */}
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-semibold text-slate-500">Taxa Plataforma (2,5%)</span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <Percent className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl sm:text-3xl font-black text-amber-600">
                  - {formatBRL(stats.totalPlatformFee)}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Taxa fixa do sistema retida</p>
              </CardContent>
            </Card>

            {/* 3. Lucro Líquido do Criador (97,5%) */}
            <Card className="border-emerald-200 bg-emerald-50/40 shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-black text-emerald-800">Seu Ganho Líquido (97,5%)</span>
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <Wallet className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600">
                  {formatBRL(stats.totalNetCreatorBRL)}
                </div>
                <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                  Disponível para repasse
                </p>
              </CardContent>
            </Card>

            {/* 4. Total de Pedidos Concluídos */}
            <Card className="border-slate-200 bg-white shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <span className="text-xs font-semibold text-slate-500">Vendas Realizadas</span>
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black text-purple-700">{stats.totalOrders}</div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {stats.totalItems} unidades entregues
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Gráficos Shadcn UI para o Perfil do Vendedor */}
        <SellerSalesCharts sales={sales} bestSellers={bestSellers} />

        {/* =========================================================================
         * HISTÓRICO DETALHADO DE VENDAS COM DISCRIMINAÇÃO DE 2,5% E 97,5%
         * ========================================================================= */}
        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs space-y-0">
          {/* Cabeçalho da Tabela e Barra de Busca */}
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-slate-900">Extrato Detalhado de Vendas & Repasses</span>
              <Badge variant="secondary" className="font-bold">
                {filteredSales.length} {filteredSales.length === 1 ? 'venda' : 'vendas'}
              </Badge>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Barra de Pesquisa */}
              <div className="relative min-w-[240px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por item, comprador ou TX..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 transition-colors"
                />
              </div>

              {/* Filtro de Categoria */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-600"
              >
                <option value="all">Todas Categorias</option>
                <option value="hat">Chapéus</option>
                <option value="shirt">Camisas</option>
                <option value="pants">Calças</option>
                <option value="accessory">Acessórios</option>
                <option value="gear">Equipamentos</option>
                <option value="other">Outros</option>
              </select>

              {/* Filtro de Período */}
              <div className="flex items-center rounded-xl bg-slate-200/80 p-0.5 text-xs">
                <button
                  onClick={() => setPeriodFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${periodFilter === 'all'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setPeriodFilter('7days')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${periodFilter === '7days'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  7 Dias
                </button>
                <button
                  onClick={() => setPeriodFilter('30days')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${periodFilter === '30days'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  30 Dias
                </button>
              </div>
            </div>
          </div>

          {/* Conteúdo da Tabela / Estado Vazio */}
          {isLoadingSales ? (
            <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <span className="text-xs font-semibold">Carregando extrato de vendas do criador...</span>
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800">
                  {searchTerm || categoryFilter !== 'all' || periodFilter !== 'all'
                    ? 'Nenhuma venda encontrada para esta busca.'
                    : 'Nenhuma venda registrada ainda para a sua conta.'}
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Assim que um comprador adquirir seus modelos 3D no marketplace,
                  o valor bruto, a taxa de 2,5% e o repasse líquido de 97,5% serão discriminados aqui.
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/admin/produtos"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm"
                >
                  <Package className="w-4 h-4" />
                  <span>Cadastrar Novo Produto UGC</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase tracking-wider font-bold text-[11px]">
                  <tr>
                    <th className="py-3.5 px-5">Produto UGC</th>
                    <th className="py-3.5 px-4">Comprador</th>
                    <th className="py-3.5 px-3 text-center">Qtd.</th>
                    <th className="py-3.5 px-4">Valor Bruto</th>
                    <th className="py-3.5 px-4">Taxa Plataforma (2,5%)</th>
                    <th className="py-3.5 px-4 font-black text-emerald-700">Seu Repasse (97,5%)</th>
                    <th className="py-3.5 px-4">Data & Transação</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSales.map((sale) => {
                    const product = sale.product;
                    const thumb = product
                      ? resolveFileUrl((product as any).image_front_url || product.thumbnail_url)
                      : null;
                    const buyerUsername = sale.order?.buyer?.username || 'Cliente Roblox';
                    const txCode = sale.order?.transaction_code || `TX-#${sale.order_id}`;
                    const grossBRL =
                      Number(sale.price_at_purchase || product?.price || 0) * (sale.quantity || 1);
                    const feeBRL =
                      sale.platform_fee != null
                        ? Number(sale.platform_fee)
                        : Math.round(grossBRL * 0.025 * 100) / 100;
                    const netBRL =
                      sale.seller_amount != null
                        ? Number(sale.seller_amount)
                        : Math.round((grossBRL - feeBRL) * 100) / 100;

                    return (
                      <tr key={sale.order_item_id} className="hover:bg-slate-50 transition-colors">
                        {/* Produto */}
                        <td className="py-3.5 px-5 flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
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
                            <span className="font-bold text-slate-900 block truncate text-sm">
                              {product?.title || `Item #${sale.product_id}`}
                            </span>
                            <span className="text-[11px] text-slate-500 block">
                              Categoria: {product?.asset_type || 'Acessório 3D'}
                            </span>
                          </div>
                        </td>

                        {/* Comprador */}
                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold text-slate-800">
                            <Users className="w-3.5 h-3.5 text-indigo-600" />
                            <span>@{buyerUsername}</span>
                          </div>
                        </td>

                        {/* Quantidade */}
                        <td className="py-3.5 px-3 text-center font-black text-slate-800">
                          {sale.quantity}x
                        </td>

                        {/* Valor Bruto */}
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {formatBRL(grossBRL)}
                        </td>

                        {/* Taxa da Plataforma (2,5%) */}
                        <td className="py-3.5 px-4 font-bold text-amber-600">
                          - {formatBRL(feeBRL)}
                          <span className="text-[10px] text-slate-400 block font-normal">(2,5% retido)</span>
                        </td>

                        {/* Repasse Líquido do Criador (97,5%) */}
                        <td className="py-3.5 px-4">
                          <div className="font-black text-emerald-600 text-sm">
                            {formatBRL(netBRL)}
                          </div>
                          <span className="text-[10px] text-emerald-700 font-bold block">
                            (97,5% líquido)
                          </span>
                        </td>

                        {/* Data e TX */}
                        <td className="py-3.5 px-4 space-y-1">
                          <div className="flex items-center gap-1 text-[11px] text-slate-600">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {sale.created_at
                                ? new Date(sale.created_at).toLocaleString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                                : 'Hoje'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                              {txCode}
                            </span>
                            <button
                              onClick={() => copyToClipboard(txCode, 'Código TX')}
                              className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Copiar código de transação"
                            >
                              {copiedTx === txCode ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Disponível</span>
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
    </div>
  );
}