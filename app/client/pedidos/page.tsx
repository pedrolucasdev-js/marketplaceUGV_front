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
  CreditCard,
  RotateCcw,
  AlertTriangle,
  X,
  ShieldCheck,
  Ban,
  Clock,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  RobuxIcon,
  RobloxAvatarPlaceholder,
} from '../produtos_view/page';
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';
import {
  Order,
  OrderItem,
  getMyOrders,
  resolveFileUrl,
  getDownload3DUrl,
  verifyStripeSession,
  requestOrderRefund,
} from '@/lib/api';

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

      // Fallback para localStorage
      const saved = localStorage.getItem('ugc_user_orders');
      if (saved) {
        const parsed = JSON.parse(saved);
        setOrders(
          parsed.map((p: any) => ({
            order_id: p.order_id || p.id || 0,
            transaction_code: p.transaction_code || p.transactionId || 'TX-LOCAL',
            created_at: p.created_at || p.date || new Date().toISOString(),
            status: p.status || 'completed',
            total_robux: p.total_robux || p.totalRobux || 0,
            total_price: p.total_price || p.totalBRL || 0,
            currency: 'BRL',
            stripe_session_id: p.stripe_session_id || null,
            stripe_payment_intent_id: p.stripe_payment_intent_id || null,
            refund_reason: p.refund_reason || null,
            refunded_at: p.refunded_at || null,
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
        localStorage.removeItem('ugc_user_cart');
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

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Abrir modal de solicitação de reembolso
  const handleOpenRefundModal = (order: Order) => {
    setSelectedOrderForRefund(order);
    setRefundReasonType('Produto incompatível ou com defeito no modelo 3D');
    setRefundCustomDetails('');
  };

  // Enviar solicitação de reembolso
  const handleSubmitRefund = async () => {
    if (!selectedOrderForRefund) return;

    const finalReason = refundCustomDetails.trim()
      ? `${refundReasonType}: ${refundCustomDetails.trim()}`
      : refundReasonType;

    setIsSubmittingRefund(true);
    try {
      const res = await requestOrderRefund({
        order_id: selectedOrderForRefund.order_id,
        reason: finalReason,
      });

      showToast('Reembolso processado com sucesso! O valor foi estornado.');
      setSelectedOrderForRefund(null);

      // Atualiza o estado local imediatamente
      if (res.data) {
        setOrders((prev) =>
          prev.map((o) => (o.order_id === res.data.order_id ? { ...o, ...res.data } : o))
        );
      }

      await loadOrders();
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao processar solicitação de reembolso.');
    } finally {
      setIsSubmittingRefund(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20">
      {/* Toast de notificação */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-[#191919] text-white text-xs font-semibold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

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

      {/* Conteúdo Principal */}
      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col space-y-6">
        {/* Banner de Verificação do Stripe em Progresso */}
        {isVerifyingStripe && (
          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs flex items-center gap-3 animate-pulse">
            <Loader2 className="w-5 h-5 text-indigo-600 animate-spin shrink-0" />
            <div className="space-y-0.5">
              <span className="font-bold block">Confirmando pagamento com a Stripe...</span>
              <span className="text-zinc-600">Estamos validando sua transação e liberando seus arquivos 3D no Roblox.</span>
            </div>
          </div>
        )}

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
              Histórico com Pagamentos Stripe, Reembolsos & Downloads 3D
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
                no catálogo, pague com cartão via Stripe ou saldo Robux e faça o download dos arquivos (.rbxm).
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
              const isRefunded = order.status === 'refunded';
              const isStripe = Boolean(order.stripe_session_id || order.stripe_payment_intent_id);

              return (
                <div
                  key={order.order_id || order.transaction_code}
                  className={`rounded-2xl border transition-all p-5 space-y-4 shadow-xs ${isRefunded
                    ? 'border-rose-200 bg-rose-50/20'
                    : 'border-zinc-200 bg-[#fafafa] hover:border-zinc-300'
                    }`}
                >
                  {/* Linha de Topo do Pedido */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200/80">
                    <div className="flex items-center gap-3 flex-wrap">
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

                      {/* Selo do Método de Pagamento */}
                      {isStripe ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">
                          <CreditCard className="w-3 h-3 text-indigo-600" />
                          <span>Stripe (Cartão)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">
                          <RobuxIcon className="w-3 h-3 text-sky-600" />
                          <span>Robux</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {/* Badge de Status */}
                      {isRefunded ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                          <span>Reembolsado</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{order.status === 'completed' ? 'Compra Concluída' : order.status}</span>
                        </span>
                      )}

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

                  {/* Banner Explicativo se o Pedido foi Reembolsado */}
                  {isRefunded && (
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-rose-900">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Reembolso Concluído & Valor Estornado</span>
                      </div>
                      <p className="text-[11px] text-rose-800 leading-relaxed pl-6">
                        {isStripe
                          ? 'O estorno deste pedido foi processado diretamente pelo Stripe para a forma de pagamento original.'
                          : 'O valor desta compra foi estornado à sua conta.'}{' '}
                        {order.refund_reason && (
                          <span className="font-semibold block mt-0.5">
                            Motivo registrado: "{order.refund_reason}"
                          </span>
                        )}
                        {order.refunded_at && (
                          <span className="text-zinc-500 block text-[10px] mt-0.5">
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

                  {/* Itens do Pedido */}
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

                              {has3D && !isRefunded && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md mt-0.5">
                                  <FileCode2 className="w-3 h-3" />
                                  <span>
                                    Objeto 3D Roblox (.{product.model_3d_format || 'rbxm'}) disponível
                                  </span>
                                </span>
                              )}

                              {isRefunded && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md mt-0.5">
                                  <Ban className="w-3 h-3" />
                                  <span>Licença 3D revogada por reembolso</span>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                            <div className="flex items-center gap-1.5 font-bold text-xs text-[#191919]">
                              <span>
                                {formatBRL(Number(product.price || item.robux_at_purchase || 0) * item.quantity)}
                              </span>
                              <span className="text-[11px] font-normal text-zinc-500 flex items-center gap-0.5">
                                (≈ {formatRobux(brlToRobux(Number(product.price || item.robux_at_purchase || 0) * item.quantity))})
                              </span>
                            </div>

                            {/* Botão de Download do Objeto 3D (Desabilitado se reembolsado) */}
                            {has3D && !isRefunded ? (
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
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Rodapé do Pedido: Totais e Botão de Solicitação de Reembolso */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-zinc-200/80 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-500">
                        Total de itens: <strong>{totalItemsCount}</strong>
                      </span>
                      <span className="text-zinc-300">•</span>
                      <div className="flex items-center gap-1.5 font-bold text-zinc-800">
                        <span>Total pago:</span>
                        <span className="text-sm font-black text-[#191919]">
                          {formatBRL(order.total_price || Number(order.total_robux) * 0.05)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Botão Solicitar Reembolso (Aparece se pedido concluído e não estornado) */}
                      {!isRefunded ? (
                        <button
                          onClick={() => handleOpenRefundModal(order)}
                          className="h-8 px-3 rounded-lg border border-zinc-300 hover:border-rose-400 hover:bg-rose-50 text-zinc-700 hover:text-rose-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Solicitar reembolso deste pedido"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-zinc-500 hover:text-rose-600" />
                          <span>Solicitar Reembolso</span>
                        </button>
                      ) : (
                        <span className="text-xs text-rose-600 font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Estorno Confirmado</span>
                        </span>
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
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full space-y-4 shadow-2xl border border-zinc-200 animate-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#191919]">
                    Solicitar Reembolso
                  </h3>
                  <span className="text-xs text-zinc-500 font-mono">
                    Pedido #{selectedOrderForRefund.order_id} • TX: {selectedOrderForRefund.transaction_code}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrderForRefund(null)}
                className="p-1 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Informações da Transação */}
            <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-600">Valor a ser estornado:</span>
                <span className="font-black text-sm text-[#191919]">
                  {formatBRL(selectedOrderForRefund.total_price)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-600">Método de Liquidação:</span>
                <span className="font-bold text-indigo-700 flex items-center gap-1">
                  {selectedOrderForRefund.stripe_session_id || selectedOrderForRefund.stripe_payment_intent_id ? (
                    <>
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Estorno Direto via Stripe (Cartão)</span>
                    </>
                  ) : (
                    <>
                      <RobuxIcon className="w-3.5 h-3.5" />
                      <span>Estorno do Saldo Robux</span>
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Seletor de Motivo */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-zinc-800 block mb-1">
                  Selecione o motivo principal:
                </label>
                <select
                  value={refundReasonType}
                  onChange={(e) => setRefundReasonType(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all cursor-pointer"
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
                <label className="text-xs font-bold text-zinc-800 block mb-1">
                  Observações adicionais (opcional):
                </label>
                <textarea
                  value={refundCustomDetails}
                  onChange={(e) => setRefundCustomDetails(e.target.value)}
                  placeholder="Explique detalhadamente o ocorrido com o produto ou o motivo do cancelamento..."
                  rows={3}
                  className="w-full p-3 rounded-xl border border-zinc-300 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
                />
              </div>
            </div>

            {/* Alerta de Condição */}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Ao confirmar, o estorno será transmitido ao <strong>Stripe</strong> e o acesso ao download do arquivo 3D deste pedido será revogado permanentemente.
              </p>
            </div>

            {/* Ações do Modal */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setSelectedOrderForRefund(null)}
                disabled={isSubmittingRefund}
                className="px-4 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmitRefund}
                disabled={isSubmittingRefund}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmittingRefund ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processando Estorno no Stripe...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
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
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-2xl border border-zinc-200 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-[#191919]">Pagamento Stripe Confirmado!</h3>
              <p className="text-xs text-zinc-500">
                Seu pagamento foi aprovado pelo Stripe e o pedido{' '}
                <strong className="text-zinc-800">#{stripeSuccessModal.order_id}</strong> já está disponível com todos os itens.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                <span>Liquidado via Stripe</span>
              </div>
              <span className="font-black text-[#191919]">
                {formatBRL(stripeSuccessModal.total_price)}
              </span>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => setStripeSuccessModal(null)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Acessar Meus Downloads 3D
              </button>
              <Link
                href="/client/home"
                className="w-full py-2.5 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-semibold transition-colors"
              >
                Voltar ao Catálogo do Mercado
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
