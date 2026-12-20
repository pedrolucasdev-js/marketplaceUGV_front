'use client';

import { cartStore } from '@/lib/cart-store';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TbReceipt, TbShoppingCart, TbHeart, TbArrowLeft, TbCircleCheck, TbCopy, TbCheck, TbShieldExclamation, TbPackage, TbFileZip, TbFolderOpen, TbLoader2, TbRefresh, TbCreditCard, TbRotate2, TbAlertTriangle, TbX, TbShieldCheck, TbBan, TbLock } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { ProductPlaceholder } from '@/components/product/product-icons';
import { formatBRL } from '@/lib/currency';
import {
  Order,
  OrderItem,
  getMyOrders,
  resolveFileUrl,
  verifyStripeSession,
  requestOrderRefund,
} from '@/lib/api';
import { OrderFilesModal } from '@/components/order/order-capsule-modal';
import { EcommerceNavbar } from '@/components/ecommerce-navbar';
import { BrandLogo } from '@/components/brand/brand-logo';

export default function PedidosPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estados do retorno do Stripe
  const [isVerifyingStripe, setIsVerifyingStripe] = useState(false);
  const [stripeSuccessModal, setStripeSuccessModal] = useState<Order | null>(null);

  // Estados do Modal de Arquivos
  const [filesModalOrder, setFilesModalOrder] = useState<Order | null>(null);

  // Estados do Modal de Solicitação de Reembolso
  const [selectedOrderForRefund, setSelectedOrderForRefund] = useState<Order | null>(null);
  const [refundReasonType, setRefundReasonType] = useState<string>(
    'Produto incompatível ou com defeito no modelo 3D'
  );
  const [refundCustomDetails, setRefundCustomDetails] = useState<string>('');
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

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
    } catch {
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user]);

  // Checa se veio redirecionado do Stripe após pagamento
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const isSuccess = params.get('success') === 'true';

    if (sessionId && isSuccess) {
      setIsVerifyingStripe(true);

      // Limpa os parâmetros da URL sem recarregar
      window.history.replaceState({}, '', '/client/pedidos');

      // Limpa o carrinho de compras salvo
      try {
        cartStore.clear();
      } catch { }

      verifyStripeSession(sessionId)
        .then((res) => {
          if (res.data) {
            setStripeSuccessModal(res.data);
            showToast('Pagamento Stripe confirmado! Seu pedido foi gerado.');
          }
        })
        .catch((err) => {
          showToast(err.message || 'Erro ao confirmar sessão de pagamento Stripe.');
        })
        .finally(() => {
          setIsVerifyingStripe(false);
          loadOrders();
        });
    } else {
      loadOrders();
    }
  }, [loadOrders]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const returnedOrder = Number(new URLSearchParams(window.location.search).get('asaas_order'));
    if (!Number.isSafeInteger(returnedOrder) || returnedOrder <= 0) return;
    let cancelled = false;
    let attempts = 0;

    const timer = window.setInterval(async () => {
      if (++attempts >= 15) window.clearInterval(timer);
      try {
        const { data } = await getMyOrders();
        if (cancelled || !data) return;
        setOrders(data);
        const order = data.find(item => item.order_id === returnedOrder);
        if (!order || order.status === 'pending') return;
        window.clearInterval(timer);
        window.history.replaceState({}, '', '/client/pedidos');
        if (order.status === 'completed' && order.asaas_checkout_id) {
          cartStore.remove(order.items?.map(item => item.product_id) ?? []);
        }
      } catch {
        // The order list can be reloaded if a temporary request fails.
      }
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isAuthenticated]);

  const hasPendingRefund = orders.some(order => order.status === 'refund_pending');
  useEffect(() => {
    if (!isAuthenticated || !hasPendingRefund) return;
    let active = true;
    async function refresh() {
      try {
        if (document.visibilityState !== 'visible') return;
        const { data } = await getMyOrders();
        if (active && data) setOrders(data);
      } catch {
        // A próxima consulta atualiza o status.
      }
    }
    const timer = window.setInterval(() => void refresh(), 12000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isAuthenticated, hasPendingRefund]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Abrir modal de solicitação de reembolso
  const handleOpenRefundModal = (order: Order) => {
    const isDownloaded = Boolean(order.downloaded_at || order.items?.some((it) => it.downloaded_at));
    if (isDownloaded) {
      showToast('Reembolso indisponível: o download dos arquivos 3D deste pedido já foi realizado.');
      return;
    }

    setSelectedOrderForRefund(order);
    setRefundReasonType('Produto incompatível ou com defeito no modelo 3D');
    setRefundCustomDetails('');
  };

  // Enviar solicitação de reembolso
  const handleSubmitRefund = async (order: Order) => {
    if (isSubmittingRefund) return;

    const isDownloaded = Boolean(
      order.downloaded_at ||
      order.items?.some((it) => it.downloaded_at)
    );
    if (isDownloaded) {
      showToast('Não é possível reembolsar um pedido cujos arquivos 3D já foram consumidos/baixados.');
      setSelectedOrderForRefund(null);
      return;
    }

    const finalReason = refundCustomDetails.trim()
      ? `${refundReasonType}: ${refundCustomDetails.trim()}`
      : refundReasonType;

    setIsSubmittingRefund(true);
    try {
      const res = await requestOrderRefund({
        order_id: order.order_id,
        reason: order.status === 'refund_pending' ? order.refund_reason || 'Reembolso solicitado' : finalReason,
      }, order.asaas_checkout_id ? 'asaas' : 'stripe');

      showToast(res.data.status === 'refunded'
        ? 'Reembolso confirmado pelo provedor de pagamento.'
        : 'Estorno em processamento. Acompanhe o status em Meus Pedidos.');
      setSelectedOrderForRefund(null);

      // Atualiza o estado local imediatamente
      if (res.data) {
        setOrders((prev) =>
          prev.map((o) => (o.order_id === res.data.order_id ? { ...o, ...res.data } : o))
        );
      }

    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao processar solicitação de reembolso.');
    } finally {
      setIsSubmittingRefund(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090d] text-slate-900 dark:text-zinc-100 flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20 transition-colors duration-200">
      {/* Toast de notificação */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-zinc-800 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
            <TbCheck className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Modern E-Commerce Navbar */}
      <EcommerceNavbar hideSubnav={true} />


      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col space-y-6">
        {isVerifyingStripe && (
          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs flex items-center gap-3 animate-pulse">
            <TbLoader2 className="w-5 h-5 text-indigo-600 animate-spin shrink-0" />
            <div className="space-y-0.5">
              <span className="font-bold block">Confirmando pagamento com a Stripe...</span>
              <span className="text-zinc-600">Estamos validando sua transação e liberando seus arquivos 3D para download imediato.</span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-zinc-800">
          <Link
            href="/client/home"
            className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 transition-colors"
          >
            <TbArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Catálogo do Mercado</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium hidden sm:inline">
              Histórico de Pedidos e Downloads 3D
            </span>
            <button
              onClick={loadOrders}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Atualizar lista de pedidos"
            >
              <TbRefresh className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {!isAuthenticated && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3">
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
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-slate-500 dark:text-zinc-400 gap-2">
            <BrandLogo size={56} />
            <span className="text-xs font-medium">Carregando seus pedidos...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-4 rounded-3xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800">
            <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 dark:text-indigo-400 flex items-center justify-center shadow-inner">
              <TbPackage className="w-10 h-10" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Você ainda não realizou nenhum pedido
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                Nenhum item foi adquirido ainda. Escolha seus modelos 3D e ativos digitais favoritos
                no catálogo, realize o checkout e faça download imediato dos seus arquivos.
              </p>
            </div>
            <Link
              href="/client/home"
              className="h-10 px-6 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center gap-2"
            >
              <span>Explorar Catálogo de Itens</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const items = order.items || [];
              const totalItemsCount = items.reduce((acc, it) => acc + (it.quantity || 1), 0);
              const isRefunded = order.status === 'refunded';
              const isRefundPending = order.status === 'refund_pending';
              const isStripe = Boolean(order.stripe_session_id || order.stripe_payment_intent_id);
              const isReleased = order.status === 'completed' && (Number(order.total_price) === 0 || Boolean(order.asaas_checkout_id) || isStripe);
              const isDownloaded = Boolean(order.downloaded_at || items.some((it) => it.downloaded_at));

              return (
                <div
                  key={order.order_id || order.transaction_code}
                  className={`rounded-2xl border transition-all p-5 space-y-4 shadow-xs ${isRefunded
                    ? 'border-rose-200 dark:border-rose-900/50 bg-rose-50/20 dark:bg-rose-950/20'
                    : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#12141c] hover:border-slate-300 dark:hover:border-zinc-700'
                    }`}
                >
                  {/* Linha de Topo do Pedido */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-zinc-800">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-bold text-sm text-slate-900 dark:text-white font-mono">
                        Pedido #{order.order_id}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400">
                        • {new Date(order.created_at).toLocaleDateString('pt-BR')} às{' '}
                        {new Date(order.created_at).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {isRefunded ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          <TbRotate2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                          <span>Reembolsado</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <TbCircleCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>{isRefundPending ? 'Estorno em processamento' :
                            order.status === 'payment_disputed' ? 'Pagamento contestado' :
                            order.status === 'completed' ? 'Compra Concluída' : order.status}</span>
                        </span>
                      )}

                      <button
                        onClick={() => handleCopy(order.transaction_code)}
                        className="text-xs font-mono text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 p-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title="Copiar código de transação"
                      >
                        <span>TX: {order.transaction_code}</span>
                        {copiedId === order.transaction_code ? (
                          <TbCheck className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <TbCopy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Banner Explicativo se o Pedido foi Reembolsado */}
                  {isRefunded && (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-950 dark:text-rose-200 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-rose-900 dark:text-rose-300">
                        <TbAlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>Reembolso Concluído & Valor Estornado</span>
                      </div>
                      <p className="text-[11px] text-rose-800 dark:text-rose-300/90 leading-relaxed pl-6">
                        {isStripe
                          ? 'O estorno deste pedido foi processado diretamente pelo Stripe para a forma de pagamento original.'
                          : 'O estorno foi registrado para a forma de pagamento original.'}{' '}
                        {order.refund_reason && (
                          <span className="font-semibold block mt-0.5">
                            Motivo registrado: "{order.refund_reason}"
                          </span>
                        )}
                        {order.refunded_at && (
                          <span className="text-slate-400 dark:text-zinc-500 block text-[10px] mt-0.5">
                            Processado em: {new Date(order.refunded_at).toLocaleDateString('pt-BR')} às{' '}
                            {new Date(order.refunded_at).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </p>
                    </div>
                  )}

                  {/* PASTA ENCAPSULADA DE ARQUIVOS DIGITAIS DO PEDIDO */}
                  <div className="rounded-2xl border border-amber-300/80 dark:border-amber-600/40 bg-gradient-to-r from-amber-50/60 via-white to-amber-50/40 dark:from-amber-950/20 dark:via-[#161822] dark:to-amber-950/10 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs hover:border-amber-400 dark:hover:border-amber-500 transition-all">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-2xs">
                        <TbFileZip className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                      </div>

                      {/* Mini preview de miniaturas dos produtos empilhadas */}
                      <div className="flex -space-x-2 shrink-0">
                        {items.slice(0, 3).map((it, idx) => {
                          const thumb = resolveFileUrl(
                            it.product?.image_front_url || it.product?.thumbnail_url
                          );
                          return (
                            <div
                              key={it.order_item_id || idx}
                              className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-800 border-2 border-white dark:border-zinc-900 shadow-xs overflow-hidden flex items-center justify-center p-0.5"
                              title={it.product?.title}
                            >
                              {thumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={thumb}
                                  alt={it.product?.title || ''}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <ProductPlaceholder />
                              )}
                            </div>
                          );
                        })}
                        {items.length > 3 && (
                          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-zinc-700 border-2 border-white dark:border-zinc-900 text-slate-700 dark:text-zinc-200 text-[11px] font-bold flex items-center justify-center shadow-xs">
                            +{items.length - 3}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {items.length === 1
                              ? `Pasta: ${items[0]?.product?.title || 'Arquivo Digital'}`
                              : `Pasta de Arquivos Digitais (${items.length} itens)`}
                          </h4>

                          {isRefunded ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded-md">
                              <TbBan className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                              <span>Licença revogada</span>
                            </span>
                          ) : !isReleased ? (
                            <span className="text-xs text-muted-foreground">Pagamento ainda sem confirmação</span>
                          ) : isDownloaded ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md">
                              <TbLock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              <span>Arquivos já baixados</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md">
                              <TbShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span>Disponível para download</span>
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                          {items.length === 1
                            ? 'Modelo 3D e arquivos digitais • Clique para abrir e baixar'
                            : `${items.map((i) => i.product?.title).filter(Boolean).slice(0, 2).join(', ')}${items.length > 2 ? '...' : ''} • Modelos 3D e Ativos Digitais`}
                        </p>
                      </div>
                    </div>

                    {/* Botão para Abrir a Pasta (Abre a Modal Simples e Normal) */}
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                      <button
                        type="button"
                        onClick={() => setFilesModalOrder(order)}
                        disabled={!isReleased}
                        className="h-9.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-sm shadow-amber-600/20 flex items-center gap-2 cursor-pointer active:scale-95"
                        title="Abrir pasta para ver os arquivos e fazer o download"
                      >
                        <TbFolderOpen className="w-4 h-4" />
                        <span>
                          {isRefunded
                            ? 'Ver Arquivos'
                            : `Abrir Pasta (${items.length} ${items.length === 1 ? 'item' : 'itens'})`}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Rodapé do Pedido: Totais e Botão de Solicitação de Reembolso */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 dark:text-zinc-400">
                        Total de itens: <strong className="text-slate-900 dark:text-white">{totalItemsCount}</strong>
                      </span>
                      <span className="text-slate-300 dark:text-zinc-700">•</span>
                      <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-zinc-200">
                        <span>Valor do pedido</span>
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {formatBRL(order.total_price || 0)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Botão Solicitar Reembolso (Aparece se pedido concluído e NÃO baixado) */}
                      {isRefunded ? (
                        <span className="text-xs text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                          <TbCheck className="w-3.5 h-3.5" />
                          <span>Estorno Confirmado</span>
                        </span>
                      ) : isRefundPending ? (
                        <button type="button" disabled={isSubmittingRefund}
                          onClick={() => void handleSubmitRefund(order)}
                          className="rounded-lg border border-slate-300 px-3 py-2 font-semibold disabled:opacity-50">
                          Consultar estorno
                        </button>
                      ) : order.status !== 'completed' || Number(order.total_price) <= 0 ? null : !isReleased ? (
                        <Link href="/faq" className="text-xs font-medium text-slate-600 underline dark:text-zinc-300">
                          Para solicitar reembolso deste pedido, fale com o suporte.
                        </Link>
                      ) : isDownloaded ? (
                        <div
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs font-semibold"
                          title="Para solicitar uma análise após baixar o arquivo 3D, fale com o suporte da loja."
                        >
                          <TbLock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>Após o download, solicite análise ao suporte</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenRefundModal(order)}
                          disabled={isSubmittingRefund}
                          className="h-8 px-3 rounded-lg border border-slate-300 dark:border-zinc-700 hover:border-rose-400 dark:hover:border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-700 dark:text-zinc-300 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          title="Solicitar reembolso deste pedido"
                        >
                          <TbRotate2 className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 hover:text-rose-600" />
                          <span>Solicitar Reembolso</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de Reembolso */}
      {selectedOrderForRefund && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12141c] rounded-3xl p-6 sm:p-7 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <TbRotate2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Solicitar Reembolso
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                    Pedido #{selectedOrderForRefund.order_id} • TX: {selectedOrderForRefund.transaction_code}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrderForRefund(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
              >
                <TbX className="w-5 h-5" />
              </button>
            </div>

            {/* Informações da Transação */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-zinc-400">Valor a ser estornado:</span>
                <span className="font-black text-sm text-slate-900 dark:text-white">
                  {formatBRL(selectedOrderForRefund.total_price)}
                </span>
              </div>
            </div>

            {/* Seletor de Motivo */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 block mb-1">
                  Selecione o motivo principal:
                </label>
                <select
                  value={refundReasonType}
                  onChange={(e) => setRefundReasonType(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all cursor-pointer"
                >
                  <option value="Produto incompatível ou com defeito no modelo 3D">
                    Produto incompatível ou com defeito no modelo 3D
                  </option>
                  <option value="Compra realizada por engano / duplicada">
                    Compra realizada por engano / duplicada
                  </option>
                  <option value="Item diferente do anúncio ou das imagens do catálogo">
                    Item diferente do anúncio ou das imagens do catálogo
                  </option>
                  <option value="Direito de arrependimento (Código de Defesa do Consumidor)">
                    Direito de arrependimento (Código de Defesa do Consumidor)
                  </option>
                  <option value="Outro motivo">Outro motivo</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 block mb-1">
                  Observações adicionais (opcional):
                </label>
                <textarea
                  value={refundCustomDetails}
                  maxLength={900}
                  onChange={(e) => setRefundCustomDetails(e.target.value)}
                  placeholder="Explique detalhadamente o ocorrido com o produto ou o motivo do cancelamento..."
                  rows={3}
                  className="w-full p-3 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
                />
              </div>
            </div>

            {/* Alerta de Condição */}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
              <TbShieldExclamation className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Ao confirmar, o pedido será enviado ao <strong>{selectedOrderForRefund.asaas_checkout_id ? 'Asaas' : 'Stripe'}</strong>.
                O download ficará indisponível enquanto o estorno estiver em processamento.
              </p>
            </div>

            {/* Ações do Modal */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setSelectedOrderForRefund(null)}
                disabled={isSubmittingRefund}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => void handleSubmitRefund(selectedOrderForRefund)}
                disabled={isSubmittingRefund}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmittingRefund ? (
                  <>
                    <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Consultando o provedor de pagamento…</span>
                  </>
                ) : (
                  <>
                    <TbRotate2 className="w-3.5 h-3.5" />
                    <span>Confirmar e Processar Reembolso</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Celebratório de Retorno do Stripe */}
      {stripeSuccessModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12141c] rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-2xl border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <TbCheck className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Pagamento Stripe Confirmado!</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Seu pagamento foi aprovado pelo Stripe e o pedido{' '}
                <strong className="text-slate-800 dark:text-zinc-200">#{stripeSuccessModal.order_id}</strong> já está disponível com todos os itens.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs text-indigo-950 dark:text-indigo-200 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold">
                <TbCreditCard className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Liquidado via Stripe</span>
              </div>
              <span className="font-black text-slate-900 dark:text-white">
                {formatBRL(stripeSuccessModal.total_price)}
              </span>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => {
                  setFilesModalOrder(stripeSuccessModal);
                  setStripeSuccessModal(null);
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Acessar Meus Downloads 3D
              </button>
              <Link
                href="/client/home"
                className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-colors"
              >
                Voltar ao Catálogo do Mercado
              </Link>
            </div>
          </div>
        </div>
      )}

      <OrderFilesModal
        isOpen={Boolean(filesModalOrder)}
        onClose={() => setFilesModalOrder(null)}
        order={filesModalOrder}
        onOrderUpdated={(updated) => {
          setOrders((prev) =>
            prev.map((o) => (o.order_id === updated.order_id ? updated : o))
          );
          if (filesModalOrder?.order_id === updated.order_id) {
            setFilesModalOrder(updated);
          }
        }}
        onShowToast={showToast}
      />
    </div>
  );
}
