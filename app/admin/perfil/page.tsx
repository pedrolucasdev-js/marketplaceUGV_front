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
  Percent,
  AlertCircle,
  Trash2,
  LogOut,
  Camera,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  OrderItem,
  getSellerSales,
  getProfile,
  updateProfile,
  uploadImage,
  resolveFileUrl,
  createStripeConnectAccount,
  getStripeConnectStatus,
  syncStripeConnectStatus,
  disconnectStripeConnectAccount,
  IStripeConnectStatusData,
} from '@/lib/api';
import { formatBRL, formatUSD } from '@/lib/currency';


export default function AdminProfilePage() {
  const { user, updateUser } = useAuth();
  const [sales, setSales] = useState<OrderItem[]>([]);
  const [isLoadingSales, setIsLoadingSales] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estados de Edição do Perfil de Vendedor e Dados Bancários
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [editBio, setEditBio] = useState(
    user?.bio || 'Criador e vendedor de itens 3D, modelos digitais e ativos exclusivos.'
  );
  const [editBannerUrl, setEditBannerUrl] = useState(user?.banner_url || '');
  const [editAvatarUrl, setEditAvatarUrl] = useState(user?.avatar_url || '');
  const [editRobloxProfile, setEditRobloxProfile] = useState(user?.roblox_profile_url || '');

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

  // Carrega perfil atualizado diretamente do backend no carregamento (resolve persistência no F5)
  const loadUserProfile = useCallback(async () => {
    try {
      const res = await getProfile();
      if (res?.data) {
        const p = res.data;
        updateUser(p);
        if (p.banner_url) setEditBannerUrl(p.banner_url);
        if (p.avatar_url) setEditAvatarUrl(p.avatar_url);
        if (p.bio) setEditBio(p.bio);
        if (p.roblox_profile_url) setEditRobloxProfile(p.roblox_profile_url);
        if (p.pix_key) setEditPixKey(p.pix_key);
        if (p.bank_name) setEditBankName(p.bank_name);
        if (p.bank_agency) setEditBankAgency(p.bank_agency);
        if (p.bank_account) setEditBankAccount(p.bank_account);
        if (p.bank_account_type) setEditBankAccountType(p.bank_account_type);
        if (p.bank_holder_name) setEditBankHolderName(p.bank_holder_name);
        if (p.bank_holder_document) setEditBankHolderDocument(p.bank_holder_document);
      }
    } catch { }
  }, [updateUser]);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  useEffect(() => {
    if (user) {
      if (user.bio !== undefined && user.bio !== null) setEditBio(user.bio);
      if (user.banner_url !== undefined && user.banner_url !== null) setEditBannerUrl(user.banner_url);
      if (user.avatar_url !== undefined && user.avatar_url !== null) setEditAvatarUrl(user.avatar_url);
      if (user.roblox_profile_url !== undefined && user.roblox_profile_url !== null) setEditRobloxProfile(user.roblox_profile_url);
      if (user.pix_key !== undefined && user.pix_key !== null) setEditPixKey(user.pix_key);
      if (user.bank_name !== undefined && user.bank_name !== null) setEditBankName(user.bank_name);
      if (user.bank_agency !== undefined && user.bank_agency !== null) setEditBankAgency(user.bank_agency);
      if (user.bank_account !== undefined && user.bank_account !== null) setEditBankAccount(user.bank_account);
      if (user.bank_account_type !== undefined && user.bank_account_type !== null) setEditBankAccountType(user.bank_account_type);
      if (user.bank_holder_name !== undefined && user.bank_holder_name !== null) setEditBankHolderName(user.bank_holder_name);
      if (user.bank_holder_document !== undefined && user.bank_holder_document !== null) setEditBankHolderDocument(user.bank_holder_document);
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
          localOrders.forEach(
            (o: {
              order_id?: number;
              transaction_code?: string;
              created_at?: string;
              buyer?: { user_id: number; username: string; email: string };
              items?: OrderItem[];
            }) => {
              if (Array.isArray(o.items)) {
                o.items.forEach((it: OrderItem) => {
                  const gross = Number(it.price_at_purchase || it.product?.price || 0) * (it.quantity || 1);
                  const fee = Math.round(gross * 0.025 * 100) / 100;
                  items.push({
                    order_item_id: it.order_item_id || Math.random(),
                    order_id: o.order_id || 1,
                    product_id: it.product_id,
                    seller_id: it.seller_id || user?.user_id,
                    quantity: it.quantity || 1,
                    price_at_purchase: it.price_at_purchase || it.product?.price || 0,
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
                        username: 'Cliente Comprador',
                        email: 'cliente@exemplo.com',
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

  // Upload direto do banner a partir de arquivo
  const handleBannerUpload = async (file: File) => {
    setIsUploadingBanner(true);
    try {
      const res = await uploadImage(file);
      setEditBannerUrl(res.url);
      const updated = await updateProfile({ banner_url: res.url });
      if (updated?.data) {
        updateUser(updated.data);
      } else {
        updateUser({ banner_url: res.url });
      }
      showToast('Banner do perfil atualizado com sucesso!');
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao enviar foto do banner.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  // Upload direto do avatar a partir de arquivo
  const handleAvatarUpload = async (file: File) => {
    setIsUploadingAvatar(true);
    try {
      const res = await uploadImage(file);
      setEditAvatarUrl(res.url);
      const updated = await updateProfile({ avatar_url: res.url });
      if (updated?.data) {
        updateUser(updated.data);
      } else {
        updateUser({ avatar_url: res.url });
      }
      showToast('Foto do perfil atualizada com sucesso!');
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao enviar foto de perfil.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Salvar perfil e dados de recebimento
  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const updatedData = {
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
      };

      const res = await updateProfile(updatedData);
      if (res?.data) {
        updateUser(res.data);
      } else {
        updateUser(updatedData);
      }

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
    const avgTicketBRL = totalOrders > 0 ? totalGrossBRL / totalOrders : 0;

    return {
      totalOrders,
      totalItems,
      totalGrossBRL,
      totalPlatformFee,
      totalNetCreatorBRL,
      avgTicketBRL,
    };
  }, [sales]);


  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col p-4 sm:p-8 font-sans antialiased">
      <div className="max-w-6xl mx-auto w-full space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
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
                Cadastre sua conta bancária, chave PIX ou Stripe Connect para receber seus pagamentos.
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

        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs relative">
          <div className="h-36 sm:h-52 w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 relative overflow-hidden group/banner">
            {editBannerUrl ? (
              <img
                src={resolveFileUrl(editBannerUrl)}
                alt="Banner do Vendedor"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full opacity-25 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
            )}

            <label className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-sm shadow-md transition-all cursor-pointer">
              {isUploadingBanner ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              ) : (
                <Camera className="w-3.5 h-3.5 text-indigo-300" />
              )}
              <span>{isUploadingBanner ? 'Enviando Banner...' : 'Alterar Banner'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isUploadingBanner}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBannerUpload(file);
                }}
              />
            </label>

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
                <div className="relative group/avatar">

                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-4xl font-extrabold shadow-lg shrink-0 overflow-hidden ring-4 ring-white">
                    {editAvatarUrl || user?.avatar_url ? (
                      <img
                        src={resolveFileUrl(editAvatarUrl || user?.avatar_url || '')}
                        alt={user?.username || 'Vendedor'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{user?.username?.[0]?.toUpperCase() || 'V'}</span>
                    )}
                  </div>

                  <label
                    className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-bold transition-opacity cursor-pointer ring-4 ring-white"
                    title="Alterar foto de perfil"
                  >
                    {isUploadingAvatar ? (
                      <Loader2 className="w-5 h-5 animate-spin mb-1 text-indigo-400" />
                    ) : (
                      <Camera className="w-5 h-5 mb-1" />
                    )}

                    <span>{isUploadingAvatar ? 'Enviando...' : 'Trocar Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploadingAvatar}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAvatarUpload(file);
                      }}
                    />
                  </label>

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

              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href={`/client/vendedor/${user?.user_id || 'starbby'}`}
                  target="_blank"
                  className="px-4 py-2 rounded-xl border border-indigo-200 hover:bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                  title="Abrir página pública do vendedor exatamente como os clientes veem"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ver Como Cliente</span>
                </Link>
              </div>

            </div>
          </div>
        </div>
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

            <div className="flex items-center gap-2.5 md:w-auto">
              <button
                type="button"
                onClick={handleConnectStripe}
                disabled={isConnectingStripe}
                className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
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

              <button
                type="button"
                onClick={handleSyncStripe}
                disabled={isSyncingStripe}
                className="flex-1 md:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                title="Sincroniza o status com a API do Stripe"
              >
                {isSyncingStripe ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>Sincronizar Status</span>
              </button>

            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-2 ">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase">Identificação Stripe</span>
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
          </div>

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
                <LogOut className="w-4 h-4 text-rose-600" />
              )}
              <span>Desconectar Conta</span>
            </button>
          )}

        </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-white border border-indigo-200 text-indigo-800 text-xs font-bold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {isEditingProfile && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Edit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Editar Perfil & Dados de Recebimento
                  </h3>
                  <p className="text-xs text-slate-500">
                    Altere banner, foto, biografia e informe suas contas para repasse líquido (97,5%).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Upload de Banner do Perfil */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-indigo-600" />
                    Banner do Perfil (Imagem de Capa)
                  </span>
                  <label className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5">
                    {isUploadingBanner ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingBanner ? 'Enviando...' : 'Enviar Arquivo do Banner'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploadingBanner}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBannerUpload(file);
                      }}
                    />
                  </label>
                </div>

                <div className="w-full h-28 rounded-xl bg-slate-200 overflow-hidden relative border border-slate-200 flex items-center justify-center">
                  {editBannerUrl ? (
                    <img
                      src={resolveFileUrl(editBannerUrl)}
                      alt="Preview Banner"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Nenhum banner configurado</span>
                  )}
                  {editBannerUrl && (
                    <button
                      type="button"
                      onClick={() => setEditBannerUrl('')}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-red-600 text-white transition-colors cursor-pointer"
                      title="Remover banner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Upload de Avatar / Foto de Perfil */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-2xl overflow-hidden shrink-0 border-2 border-white shadow-sm">
                    {editAvatarUrl ? (
                      <img
                        src={resolveFileUrl(editAvatarUrl)}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{user?.username?.[0]?.toUpperCase() || 'V'}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Foto de Perfil (Avatar)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Suporta arquivos PNG, JPG ou WebP de qualquer resolução.
                    </span>
                  </div>
                </div>

                <label className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 shadow-xs">
                  {isUploadingAvatar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-indigo-600" />
                  )}
                  <span>{isUploadingAvatar ? 'Enviando...' : 'Enviar Foto'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploadingAvatar}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleAvatarUpload(file);
                    }}
                  />
                </label>
              </div>

              {/* Bio e Portfólio / Redes */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Biografia / Descrição da Loja
                  </label>
                  <textarea
                    rows={3}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="Conte sobre seus modelos 3D, estilo de criação e itens..."
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Portfólio / Site Oficial ou Rede Social (Opcional)
                  </label>
                  <input
                    type="url"
                    value={editRobloxProfile}
                    onChange={(e) => setEditRobloxProfile(e.target.value)}
                    placeholder="https://seusite.com ou @perfil"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-emerald-600" />
                  <span>Dados para Repasse Líquido (97,5% Criador)</span>
                </span>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Chave PIX
                  </label>
                  <input
                    type="text"
                    value={editPixKey}
                    onChange={(e) => setEditPixKey(e.target.value)}
                    placeholder="CPF, e-mail, telefone ou chave aleatória"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Banco
                    </label>
                    <input
                      type="text"
                      value={editBankName}
                      onChange={(e) => setEditBankName(e.target.value)}
                      placeholder="Ex: Nubank, Inter, Itaú"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Agência
                    </label>
                    <input
                      type="text"
                      value={editBankAgency}
                      onChange={(e) => setEditBankAgency(e.target.value)}
                      placeholder="0001"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Número da Conta
                    </label>
                    <input
                      type="text"
                      value={editBankAccount}
                      onChange={(e) => setEditBankAccount(e.target.value)}
                      placeholder="1234567-8"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Tipo de Conta
                    </label>
                    <select
                      value={editBankAccountType}
                      onChange={(e) => setEditBankAccountType(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    >
                      <option value="corrente">Conta Corrente</option>
                      <option value="poupanca">Conta Poupança</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Nome do Titular
                    </label>
                    <input
                      type="text"
                      value={editBankHolderName}
                      onChange={(e) => setEditBankHolderName(e.target.value)}
                      placeholder="Nome Completo"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      CPF ou CNPJ do Titular
                    </label>
                    <input
                      type="text"
                      value={editBankHolderDocument}
                      onChange={(e) => setEditBankHolderDocument(e.target.value)}
                      placeholder="000.000.000-00"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSavingProfile}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSavingProfile ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando Alterações...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Salvar Dados Cadastrais</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}