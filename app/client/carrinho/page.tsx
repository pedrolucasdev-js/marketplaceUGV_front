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
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Product, resolveFileUrl, checkoutOrder } from '@/lib/api';
import {
  RobuxIcon,
  RobloxAvatarPlaceholder,
  CartItem,
} from '../produtos_view/page';

export default function CarrinhoPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [cart, setCart] = useState<CartItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Carrega carrinho do localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ugc_user_cart');
      if (saved) {
        setCart(JSON.parse(saved));
      }
    } catch {}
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

  const totalRobux = useMemo(
    () => cart.reduce((acc, item) => acc + Number(item.product.price) * item.quantity, 0),
    [cart]
  );

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (!isAuthenticated) {
      showToast('Por favor, faça login para concluir a compra e vincular ao seu perfil!');
      router.push('/auth/login');
      return;
    }

    setIsCheckingOut(true);
    try {
      const itemsPayload = cart.map((item) => ({
        product_id: item.product.item_id,
        quantity: item.quantity,
      }));

      const res = await checkoutOrder(itemsPayload);
      const createdOrder = res.data;

      // Mantém fallback sincronizado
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
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20">
      {/* Toast */}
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
            <div className="flex items-center gap-2 text-[#00a2ff] font-bold text-sm sm:text-base">
              <ShoppingCart className="w-4 h-4" />
              <span>Carrinho de Compras ({totalCount})</span>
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

            {isCreatorOrAdmin && (
              <Link
                href="/admin/dashboard"
                className="hidden md:flex h-9 px-3 rounded-lg border border-zinc-300 hover:border-zinc-400 bg-white text-zinc-800 text-xs font-bold items-center gap-1.5 transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                <span>Painel</span>
              </Link>
            )}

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

      {/* Conteúdo do Carrinho */}
      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
          <Link
            href="/client/home"
            className="text-xs text-zinc-500 hover:text-zinc-800 flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continuar Comprando no Mercado</span>
          </Link>
          <span className="text-xs text-zinc-500">
            {totalCount} item(ns) no seu carrinho
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-[#f2f4f5] text-zinc-400 flex items-center justify-center">
              <ShoppingCart className="w-10 h-10" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-[#191919]">
                Seu carrinho está vazio
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Navegue pelo catálogo de itens UGC no Mercado Roblox e clique em "Adicionar ao Carrinho"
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
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#fafafa] border border-zinc-200"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 rounded-xl bg-[#f2f4f5] overflow-hidden shrink-0 flex items-center justify-center p-1.5">
                      {product.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveFileUrl(product.thumbnail_url)}
                          alt={product.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <RobloxAvatarPlaceholder />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-[#191919] truncate" title={product.title}>
                        {product.title}
                      </h4>
                      <span className="text-xs text-zinc-500 block mt-0.5">
                        {product.asset_type.toUpperCase()} • ID: #{product.item_id}
                      </span>
                      <div className="flex items-center gap-1 text-xs font-bold text-[#191919] mt-1">
                        <RobuxIcon className="w-3.5 h-3.5" />
                        <span>{Number(product.price).toLocaleString('pt-BR')} Robux cada</span>
                      </div>
                    </div>
                  </div>

                  {/* Controles de Quantidade */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2 border border-zinc-300 rounded-lg p-1 bg-white">
                      <button
                        onClick={() => updateQuantity(product.item_id, -1)}
                        className="w-7 h-7 rounded text-xs font-bold hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.item_id, 1)}
                        className="w-7 h-7 rounded text-xs font-bold hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(product.item_id)}
                      className="p-2 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      title="Remover item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Painel Lateral de Resumo e Checkout */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-zinc-200 bg-[#fafafa] p-5 space-y-4 shadow-xs">
                <h3 className="font-bold text-sm text-[#191919]">Resumo do Pedido</h3>

                <div className="space-y-2 text-xs text-zinc-600 border-b border-zinc-200 pb-3">
                  <div className="flex items-center justify-between">
                    <span>Quantidade de Itens</span>
                    <span className="font-bold text-[#191919]">{totalCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Subtotal em Robux</span>
                    <span className="font-bold text-[#191919] flex items-center gap-1">
                      <RobuxIcon className="w-3.5 h-3.5" />
                      <span>{totalRobux.toLocaleString('pt-BR')}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Taxa de Entrega Roblox</span>
                    <span className="font-semibold text-emerald-600">Grátis (Instantâneo)</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-base font-black text-[#191919] pt-1">
                  <span>Total Final:</span>
                  <div className="flex items-center gap-1 text-[#191919]">
                    <RobuxIcon className="w-4 h-4" />
                    <span>{totalRobux.toLocaleString('pt-BR')} Robux</span>
                  </div>
                </div>

                <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Transação segura conectada à API oficial do Roblox UGC.</span>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={isCheckingOut}
                  className="w-full h-11 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
                >
                  {isCheckingOut ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processando Pedido no Banco...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Finalizar Compra ({totalRobux.toLocaleString('pt-BR')} Robux)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal de Sucesso de Pedido */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-2xl border border-zinc-200 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-[#191919]">Compra Concluída com Sucesso!</h3>
              <p className="text-xs text-zinc-500">
                Seu pedido <strong className="text-zinc-800">#{createdOrderId}</strong> foi processado
                e os itens já estão associados à sua conta.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-600 flex items-center justify-between">
              <span>Status da Entrega:</span>
              <span className="font-bold text-emerald-600">Entregue no Roblox</span>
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
                className="w-full py-2.5 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-semibold transition-colors"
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
