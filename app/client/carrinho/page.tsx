'use client';

import { cartStore } from '@/lib/cart-store';
import { useCart } from '@/hooks/use-cart';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TbShoppingCart, TbReceipt, TbHeart, TbArrowLeft, TbTrash, TbCheck, TbShieldCheck, TbExternalLink, TbShieldExclamation, TbLoader2, TbCreditCard, TbLock, TbAlertTriangle, TbCircleCheck, TbTicket } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { resolveFileUrl, checkoutOrder, cancelAsaasOrder, createAsaasCheckout, getCheckoutQuote, type CheckoutQuote } from '@/lib/api';
import { ProductPlaceholder } from '@/components/product/product-icons';
import { useCurrency } from '@/context/currency-context';
import { CurrencySwitcher } from '@/components/currency/currency-switcher';
import { EcommerceNavbar } from '@/components/ecommerce-navbar';

export default function CarrinhoPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { currency, formatDual } = useCurrency();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const { items: cart, count: totalCount } = useCart();
  const itemsPayload = useMemo(
    () => cart.map((item) => ({ product_id: item.product.item_id, quantity: item.quantity })),
    [cart],
  );
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  // Cupom de desconto: o código só conta depois que o servidor o aceita na cotação
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const quoteKey = JSON.stringify([itemsPayload, quoteAttempt, couponCode]);
  const [quoteResult, setQuoteResult] = useState<{ key: string; data?: CheckoutQuote; error?: string }>();
  const currentQuote = quoteResult?.key === quoteKey ? quoteResult : undefined;
  const quote = currentQuote?.data;
  const totalBRL = (quote?.subtotal_cents ?? 0) / 100;
  const finalTotalBRL = (quote?.total_cents ?? 0) / 100;
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string>('');
  const [isCanceledBannerVisible, setIsCanceledBannerVisible] = useState(false);

  const [isCheckingOutDirect, setIsCheckingOutDirect] = useState(false);
  const [isCheckingOutAsaas, setIsCheckingOutAsaas] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    // Verifica se retornou do Asaas com cancelamento
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('canceled') === 'true') {
        setIsCanceledBannerVisible(true);
        window.history.replaceState({}, '', '/client/carrinho');
        // Libera na hora os itens reservados pelo checkout abandonado.
        const orderId = Number(params.get('asaas_order'));
        if (Number.isSafeInteger(orderId) && orderId > 0) {
          cancelAsaasOrder(orderId)
            .catch(() => undefined) // a rotina do servidor libera de qualquer forma ao fim do prazo
            .finally(() => setQuoteAttempt((attempt) => attempt + 1));
        }
      }
    }
  }, []);

  useEffect(() => {
    if (itemsPayload.length === 0) return;
    const controller = new AbortController();
    getCheckoutQuote(itemsPayload, controller.signal, couponCode || undefined)
      .then((data) => {
        if (!controller.signal.aborted) setQuoteResult({ key: quoteKey, data });
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setQuoteResult({ key: quoteKey, error: err instanceof Error ? err.message : 'Não foi possível calcular o total.' });
      });
    return () => controller.abort();
  }, [itemsPayload, quoteKey, couponCode]);

  const appliedCoupon = quote?.coupon ?? null;
  const discountBRL = (quote?.discount_cents ?? 0) / 100;

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (!isAuthenticated) {
      showToast('Entre na sua conta para usar um cupom.');
      router.push('/auth/login?redirect=/client/carrinho');
      return;
    }
    setCheckoutError(null);
    setCouponCode(code);
  };

  const removeCoupon = () => {
    setCouponCode('');
    setCouponInput('');
  };

  const removeItem = (itemId: number) => {
    try {
      cartStore.remove([itemId]);
      showToast('Item removido do carrinho.');
    } catch {
      showToast('Erro ao remover item do carrinho.');
    }
  };

  // Pagamento via Asaas Checkout
  const handleAsaasCheckout = async () => {
    if (!quote || quote.total_cents <= 0) return;
    if (!isAuthenticated) {
      showToast('Por favor, faça login com sua conta para pagar com Asaas!');
      router.push('/auth/login?redirect=/client/carrinho');
      return;
    }

    setIsCheckingOutAsaas(true);
    setCheckoutError(null);
    try {
      const res = await createAsaasCheckout(itemsPayload, quote.total_cents, appliedCoupon?.code);

      if (res.url) {
        // Redireciona diretamente para a página de checkout oficial do Asaas
        window.location.href = res.url;
      } else {
        throw new Error('URL de checkout do Asaas não retornada.');
      }
    } catch (err: unknown) {
      const e = err as { message?: string; statusCode?: number };
      const msg = e.message || 'Falha ao iniciar checkout no Asaas.';
      setCheckoutError(msg);
      if (e.statusCode === 409) setQuoteAttempt((attempt) => attempt + 1);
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
      setIsCheckingOutAsaas(false);
    }
  };

  // Pagamento direto interno (Carteira Digital)
  const handleDirectCheckout = async () => {
    if (!quote || quote.total_cents !== 0) return;
    if (!isAuthenticated) {
      showToast('Por favor, faça login para concluir a compra e vincular ao seu perfil!');
      router.push('/auth/login');
      return;
    }

    setIsCheckingOutDirect(true);
    try {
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

      try {
        cartStore.remove(itemsPayload.map((item) => item.product_id));
      } catch {
        showToast('Compra concluída. Não foi possível atualizar o carrinho.');
      }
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
    if (finalTotalBRL > 0) {
      handleAsaasCheckout();
    } else {
      handleDirectCheckout();
    }
  };

  const isBusy = isCheckingOutAsaas || isCheckingOutDirect;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090d] text-slate-900 dark:text-zinc-100 flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20 transition-colors duration-200">
      {/* Toast */}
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

      {/* Conteúdo do Carrinho */}
      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col space-y-6">
        {/* Banner se cancelou no Asaas */}
        {isCanceledBannerVisible && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2.5">
              <TbAlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                O pagamento via <strong>Asaas Checkout</strong> foi cancelado. Seus itens continuam salvos no carrinho caso queira tentar novamente.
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
            <TbArrowLeft className="w-3.5 h-3.5" />
            <span>Continuar Comprando no Mercado</span>
          </Link>
          <span className="text-xs text-slate-500 dark:text-zinc-400">
            {totalCount} item(ns) no seu carrinho
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-4 rounded-3xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800">
            <div className="w-20 h-20 rounded-3xl bg-slate-100 dark:bg-zinc-800/80 text-slate-400 dark:text-zinc-500 flex items-center justify-center">
              <TbShoppingCart className="w-10 h-10" />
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
              {cart.map(({ product }) => (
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
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Licença única</span>

                    <button
                      onClick={() => removeItem(product.item_id)}
                      className="p-2 text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                      title="Remover item"
                    >
                      <TbTrash className="w-4 h-4" />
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
                      {quote ? formatDual(totalBRL).primary : '—'}
                    </span>
                  </div>
                  {quote && discountBRL > 0 && (
                    <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Cupom {appliedCoupon?.code}</span>
                      <span className="font-bold">− {formatDual(discountBRL).primary}</span>
                    </div>
                  )}
                  {quote && quote.fee_amount_cents > 0 && (
                    <div className="flex items-center justify-between">
                      <span>Taxa fixa da plataforma</span>
                      <span className="font-semibold">{formatDual(quote.fee_amount_cents / 100).primary}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span>Equivalente</span>
                    <span className="font-semibold text-slate-500 dark:text-zinc-400">
                      {quote ? formatDual(totalBRL).secondary : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Entrega Digital</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Grátis (Download Imediato)</span>
                  </div>
                </div>

                {/* Cupom de desconto */}
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold min-w-0">
                      <TbTicket className="w-4 h-4 shrink-0" />
                      <span className="truncate">Cupom <strong className="font-mono">{appliedCoupon.code}</strong> aplicado</span>
                    </span>
                    <button type="button" onClick={removeCoupon} className="text-slate-500 hover:text-rose-600 font-semibold cursor-pointer shrink-0">
                      Remover
                    </button>
                  </div>
                ) : (
                  <form onSubmit={applyCoupon} className="space-y-1.5">
                    <label htmlFor="coupon-code" className="text-xs font-bold text-slate-700 dark:text-zinc-300 block">Cupom de desconto</label>
                    <div className="flex gap-2">
                      <input
                        id="coupon-code"
                        value={couponInput}
                        maxLength={40}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                        placeholder="Digite o código"
                        className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={!couponInput.trim() || (!!couponCode && !currentQuote)}
                        className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Aplicar
                      </button>
                    </div>
                    {quote?.coupon_error && couponCode && (
                      <p role="alert" className="text-[11px] text-rose-600 dark:text-rose-400">{quote.coupon_error}</p>
                    )}
                  </form>
                )}

                {!quote && (
                  currentQuote?.error ? (
                    <div className="space-y-2 text-sm">
                      <p role="alert" className="text-rose-600 dark:text-rose-400">{currentQuote.error}</p>
                      <button type="button" className="font-semibold text-indigo-500" onClick={() => setQuoteAttempt((attempt) => attempt + 1)}>Recalcular total</button>
                    </div>
                  ) : <p role="status" className="text-sm">Calculando total…</p>
                )}
                {quote && (
                  <>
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

                      <p className="text-xs text-slate-600 dark:text-zinc-300">
                        {finalTotalBRL > 0 ? 'Pix ou cartão pelo Asaas. Seus arquivos ficam disponíveis após a confirmação do pagamento.' : 'O pedido gratuito libera os arquivos imediatamente.'}
                      </p>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 pt-1">
                      <TbLock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Criptografia SSL de 256 bits com garantia e suporte a reembolso.</span>
                    </div>

                    {checkoutError && (
                      <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                        {checkoutError}
                      </p>
                    )}
                    {/* Botão de Finalização Conforme o Método Selecionado */}
                    {finalTotalBRL > 0 ? (
                      <button
                        onClick={handlePrimaryAction}
                        disabled={isBusy}
                        className="w-full h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
                      >
                        {isCheckingOutAsaas ? (
                          <>
                            <TbLoader2 className="w-4 h-4 animate-spin" />
                            <span>Abrindo Checkout Seguro Asaas...</span>
                          </>
                        ) : (
                          <>
                            <TbCreditCard className="w-4 h-4" />
                            <span>Pagar com Asaas ({formatDual(finalTotalBRL).primary})</span>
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
                            <TbLoader2 className="w-4 h-4 animate-spin" />
                            <span>Finalizando pedido…</span>
                          </>
                        ) : (
                          <>
                            <TbCheck className="w-4 h-4" />
                            <span>Finalizar pedido gratuito</span>
                          </>
                        )}
                      </button>
                    )}
                  </>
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
              <TbCheck className="w-8 h-8" />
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
