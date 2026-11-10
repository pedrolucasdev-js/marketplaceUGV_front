'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingCart,
  Receipt,
  Heart,
  ArrowLeft,
  Trash2,
  Check,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  Loader2,
  CreditCard,
  Lock,
  AlertTriangle,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Product, resolveFileUrl, checkoutOrder, createStripeCheckoutSession } from '@/lib/api';
import { ProductPlaceholder } from '@/components/product/product-icons';
import { CartItem } from '../produtos_view/page';
import { formatBRL } from '@/lib/currency';
import { useCurrency } from '@/context/currency-context';
import { CurrencySwitcher } from '@/components/currency/currency-switcher';
import { EcommerceNavbar } from '@/components/ecommerce-navbar';

export default function CarrinhoPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { currency, formatDual } = useCurrency();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [cart, setCart] = useState<CartItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'direct'>('stripe');
  const [isCanceledBannerVisible, setIsCanceledBannerVisible] = useState(false);

  const [isCheckingOutDirect, setIsCheckingOutDirect] = useState(false);
  const [isCheckingOutStripe, setIsCheckingOutStripe] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Carrega carrinho do localStorage e verifica parâmetros de retorno
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ugc_user_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const realItems = parsed.filter((it: CartItem) => it?.product && Number(it.product.item_id) < 9000);
          setCart(realItems);
          localStorage.setItem('ugc_user_cart', JSON.stringify(realItems));
        }
      }
    } catch {}

    // Verifica se retornou do Stripe com cancelamento
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('canceled') === 'true') {
        setIsCanceledBannerVisible(true);
        window.history.replaceState({}, '', '/client/carrinho');
      }
    }
  }, []);

  const saveCart = (items: CartItem[]) => {
    setCart(items);
    localStorage.setItem('ugc_user_cart', JSON.stringify(items));
  };

  const updateQuantity = (itemId: number, delta: number) => {
    const updated = cart
      .map((item) => {
        if (item.product.item_id === itemId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];
    saveCart(updated);
  };

  const removeItem = (itemId: number) => {
    const updated = cart.filter((item) => item.product.item_id !== itemId);
    saveCart(updated);
    showToast('Item removido do carrinho.');
  };

  const totalCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const totalBRL = useMemo(
    () => cart.reduce((acc, item) => acc + Number(item.product.price) * item.quantity, 0),
    [cart]
  );

  // Taxa de serviço da plataforma (2.5% somada ao subtotal igual iFood)
  const platformFeeRate = 0.025;
  const platformFeeBRL = useMemo(
    () => Math.round(totalBRL * platformFeeRate * 100) / 100,
    [totalBRL]
  );

  const finalTotalBRL = useMemo(
    () => totalBRL + platformFeeBRL,
    [totalBRL, platformFeeBRL]
  );

  // Pagamento via Stripe Checkout
  const handleStripeCheckout = async () => {
    if (cart.length === 0) return;
    if (!isAuthenticated) {
      showToast('Por favor, faça login com sua conta para pagar com Stripe!');
      router.push('/auth/login?redirect=/client/carrinho');
      return;
    }

    setIsCheckingOutStripe(true);
    try {
      const itemsPayload = cart.map((item) => ({
        product_id: item.product.item_id,
        quantity: item.quantity,
      }));

      const res = await createStripeCheckoutSession({
        items: itemsPayload,
      });

      if (res.data?.url) {
        // Redireciona diretamente para a página de checkout oficial do Stripe
        window.location.href = res.data.url;
      } else {
        throw new Error('URL de checkout do Stripe não retornada.');
      }
    } catch (err: unknown) {
      const e = err as { message?: string; statusCode?: number };
      const msg = e.message || 'Falha ao iniciar checkout no Stripe.';
      showToast(msg);
      if (
        msg.includes('expirou') ||
        msg.includes('login') ||
        msg.includes('comprador não encontrado') ||
        e.statusCode === 401
      ) {
        setTimeout(() => {
          router.push('/auth/login?redirect=/client/carrinho');
        }, 1500);
      }
      setIsCheckingOutStripe(false);
    }
  };

  // Pagamento direto interno (Carteira Digital)
  const handleDirectCheckout = async () => {
    if (cart.length === 0) return;
    if (!isAuthenticated) {
      showToast('Por favor, faça login para concluir a compra e vincular ao seu perfil!');
      router.push('/auth/login');
      return;
    }

    setIsCheckingOutDirect(true);
    try {
      const itemsPayload = cart.map((item) => ({
        product_id: item.product.item_id,
        quantity: item.quantity,
      }));

      const res = await checkoutOrder(itemsPayload);
      const createdOrder = res.data;

      // Mantém sincronizado no localStorage
      try {
        const currentOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        localStorage.setItem(
          'ugc_user_orders',
          JSON.stringify([createdOrder, ...currentOrders])
        );
      } catch {}

      saveCart([]);
      setCreatedOrderId(createdOrder.transaction_code || String(createdOrder.order_id));
      setIsSuccessModalOpen(true);
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao processar compra.');
    } finally {
      setIsCheckingOutDirect(false);
    }
  };

  const handlePrimaryAction = () => {
    if (paymentMethod === 'stripe') {
      handleStripeCheckout();
    } else {
      handleDirectCheckout();
    }
  };

  const isBusy = isCheckingOutStripe || isCheckingOutDirect;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090d] text-slate-900 dark:text-zinc-100 flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20 transition-colors duration-200">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-zinc-800 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Modern E-Commerce Navbar */}
      <EcommerceNavbar hideSubnav={true} />

      {/* Conteúdo do Carrinho */}
      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col space-y-6">
        {/* Banner se cancelou no Stripe */}
        {isCanceledBannerVisible && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                O pagamento via <strong>Stripe Checkout</strong> foi cancelado. Seus itens continuam salvos no carrinho caso queira tentar novamente.
              </span>
            </div>
            <button
              onClick={() => setIsCanceledBannerVisible(false)}
              className="text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 font-bold text-xs cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-zinc-800">
          <Link
            href="/client/home"
            className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continuar Comprando no Mercado</span>
          </Link>
          <span className="text-xs text-slate-500 dark:text-zinc-400">
            {totalCount} item(ns) no seu carrinho
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-4 rounded-3xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800">
            <div className="w-20 h-20 rounded-3xl bg-slate-100 dark:bg-zinc-800/80 text-slate-400 dark:text-zinc-500 flex items-center justify-center">
              <ShoppingCart className="w-10 h-10" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Seu carrinho está vazio
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                Navegue pelo catálogo de itens e modelos digitais no Mercado e clique em "Adicionar ao Carrinho"
                para incluir seus itens desejados.
              </p>
            </div>
            <Link
              href="/client/home"
              className="h-10 px-6 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center gap-2"
            >
              <span>Explorar Catálogo do Mercado</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Lista de Itens do Carrinho */}
            <div className="lg:col-span-2 space-y-3">
              {cart.map(({ product, quantity }) => (
                <div
                  key={product.item_id}
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800 shadow-xs"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Link
                      href={`/client/produtos/${product.item_id}`}
                      className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-zinc-800/70 overflow-hidden shrink-0 flex items-center justify-center p-1.5 hover:opacity-85 transition-opacity border border-slate-200/50 dark:border-zinc-700/50"
                    >
                      {product.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveFileUrl(product.thumbnail_url)}
                          alt={product.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <ProductPlaceholder />
                      )}
                    </Link>
                    <div className="min-w-0">
                      <Link
                        href={`/client/produtos/${product.item_id}`}
                        className="font-bold text-sm text-slate-900 dark:text-white hover:text-[#00a2ff] dark:hover:text-[#00a2ff] transition-colors truncate block"
                        title={product.title}
                      >
                        {product.title}
                      </Link>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 block mt-0.5">
                        {product.asset_type.toUpperCase()} • ID: #{product.item_id}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white mt-1">
                        <span>{formatDual(product.price).primary} cada</span>
                        <span className="text-slate-400 dark:text-zinc-500 font-normal text-[11px] flex items-center gap-0.5">
                          ({formatDual(product.price).secondary})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Controles de Quantidade */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2 border border-slate-200 dark:border-zinc-700 rounded-lg p-1 bg-slate-50 dark:bg-zinc-900">
                      <button
                        onClick={() => updateQuantity(product.item_id, -1)}
                        className="w-7 h-7 rounded text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold w-5 text-center text-slate-900 dark:text-white">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.item_id, 1)}
                        className="w-7 h-7 rounded text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(product.item_id)}
                      className="p-2 text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      title="Remover item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Painel Lateral de Resumo e Formas de Pagamento */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#12141c] p-5 space-y-4 shadow-xs">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Resumo do Pedido</h3>

                <div className="space-y-2 text-xs text-slate-600 dark:text-zinc-400 border-b border-slate-100 dark:border-zinc-800 pb-3">
                  <div className="flex items-center justify-between">
                    <span>Quantidade de Itens</span>
                    <span className="font-bold text-slate-900 dark:text-white">{totalCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Subtotal ({currency === 'USD' ? 'USD' : 'BRL'})</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatDual(totalBRL).primary}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Equivalente</span>
                    <span className="font-semibold text-slate-500 dark:text-zinc-400">
                      {formatDual(totalBRL).secondary}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Entrega Digital</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Grátis (Download Imediato)</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-base font-black text-slate-900 dark:text-white pt-1">
                  <span>Total Final:</span>
                  <div className="flex items-baseline gap-1.5 text-slate-900 dark:text-white">
                    <span className="text-lg">{formatDual(finalTotalBRL).primary}</span>
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">({formatDual(finalTotalBRL).secondary})</span>
                  </div>
                </div>

                {/* Seletor de Modo de Pagamento */}
                <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-2.5">
                  <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 block">
                    Forma de Pagamento:
                  </span>

                  {/* Opção Stripe */}
                  <label
                    onClick={() => setPaymentMethod('stripe')}
                    className={`relative p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                      paymentMethod === 'stripe'
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20 shadow-xs'
                        : 'border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 hover:border-slate-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="payment_method"
                          checked={paymentMethod === 'stripe'}
                          onChange={() => setPaymentMethod('stripe')}
                          className="w-4 h-4 text-indigo-600 accent-indigo-600"
                        />
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 dark:text-white">
                          <CreditCard className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span>Stripe Checkout</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                        Oficial
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 pl-6 leading-relaxed">
                      Cartão de Crédito/Débito (Visa, Mastercard, Elo, Hipercard, Amex), Apple Pay e Google Pay com reembolso facilitado.
                    </p>
                  </label>

                  {/* Opção Saldo Carteira / Direto */}
                  <label
                    onClick={() => setPaymentMethod('direct')}
                    className={`relative p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                      paymentMethod === 'direct'
                        ? 'border-[#00a2ff] bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-[#00a2ff]/20 shadow-xs'
                        : 'border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 hover:border-slate-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="payment_method"
                          checked={paymentMethod === 'direct'}
                          onChange={() => setPaymentMethod('direct')}
                          className="w-4 h-4 text-[#00a2ff] accent-[#00a2ff]"
                        />
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 dark:text-white">
                          <Wallet className="w-4 h-4 text-[#00a2ff]" />
                          <span>Carteira da Plataforma / Checkout Direto</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 pl-6 leading-relaxed">
                      Pagamento imediato debitando saldo da sua conta no marketplace de itens digitais.
                    </p>
                  </label>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 pt-1">
                  <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Criptografia SSL de 256 bits com garantia e suporte a reembolso.</span>
                </div>

                {/* Botão de Finalização Conforme o Método Selecionado */}
                {paymentMethod === 'stripe' ? (
                  <button
                    onClick={handlePrimaryAction}
                    disabled={isBusy}
                    className="w-full h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
                  >
                    {isCheckingOutStripe ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Abrindo Checkout Seguro Stripe...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>Pagar com Stripe ({formatDual(finalTotalBRL).primary})</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={handlePrimaryAction}
                    disabled={isBusy}
                    className="w-full h-11 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
                  >
                    {isCheckingOutDirect ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processando Pedido no Banco...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Finalizar Compra Direta ({formatDual(finalTotalBRL).primary})</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal de Sucesso de Pedido Direto */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12141c] rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-2xl border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Compra Concluída com Sucesso!</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Seu pedido <strong className="text-slate-800 dark:text-zinc-200">#{createdOrderId}</strong> foi processado
                e os itens já estão associados à sua conta.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 text-xs text-slate-600 dark:text-zinc-400 flex items-center justify-between">
              <span>Status da Entrega:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">Disponível para Download</span>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <Link
                href="/client/pedidos"
                className="w-full py-2.5 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-colors"
              >
                Ver Meus Pedidos
              </Link>
              <Link
                href="/client/home"
                className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold transition-colors"
              >
                Voltar para o Catálogo do Mercado
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
